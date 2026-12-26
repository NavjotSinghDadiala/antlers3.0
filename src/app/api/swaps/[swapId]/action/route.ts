import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  commitCacheInvalidationInTx,
  prepareCacheInvalidationInTx,
} from "@/lib/integrations/cache-outbox.server";
import { invalidatePublicCache } from "@/lib/integrations/redis";
import { createNotification } from "@/lib/notifications/notify.server";

const swapActionSchema = z.object({
  action: z.enum(["ACCEPT", "REJECT", "CANCEL", "CONFIRM_EXCHANGE"]),
  reason: z.string().trim().max(400).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ swapId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { swapId } = await context.params;
    const { action, reason } = await parseJsonBody(request, swapActionSchema);

    const db = getAdminDb();
    const swapRef = db.collection("swaps").doc(swapId);
    const now = new Date().toISOString();

    const outcome = await db.runTransaction(async (tx) => {
      const snap = await tx.get(swapRef);
      if (!snap.exists) {
        throw new AppError("Swap proposal not found.", 404, "SWAP_NOT_FOUND");
      }

      const s = snap.data() ?? {};
      const isProposer = s.proposerId === session.uid;
      const isRecipient = s.recipientId === session.uid;
      if (!isProposer && !isRecipient) {
        throw new AppError(
          "You are not a participant in this swap.",
          403,
          "SWAP_FORBIDDEN"
        );
      }

      const targetRef = db.collection("items").doc(String(s.targetItemId));
      const offeredRef = db.collection("items").doc(String(s.offeredItemId));
      const [targetSnap, offeredSnap, outboxIntent] = await Promise.all([
        tx.get(targetRef),
        tx.get(offeredRef),
        prepareCacheInvalidationInTx(tx, "antlers3:public:items"),
      ]);

      let nextStatus = String(s.status);
      const updates: Record<string, unknown> = { updatedAt: now };

      if (action === "ACCEPT") {
        if (!isRecipient) {
          throw new AppError(
            "Only the recipient owner can accept a swap proposal.",
            403,
            "RECIPIENT_ONLY"
          );
        }
        if (s.status !== "PENDING") {
          throw new AppError("Only pending proposals can be accepted.", 400, "INVALID_TRANSITION");
        }
        if (
          !targetSnap.exists ||
          !offeredSnap.exists ||
          targetSnap.data()?.isAvailable === false ||
          offeredSnap.data()?.isAvailable === false
        ) {
          throw new AppError(
            "One of the items is no longer available for this swap.",
            409,
            "ITEMS_NO_LONGER_AVAILABLE"
          );
        }

        nextStatus = "ACCEPTED";
        updates.status = nextStatus;
        updates.acceptedAt = now;
        tx.update(targetRef, { isAvailable: false, updatedAt: now });
        tx.update(offeredRef, { isAvailable: false, updatedAt: now });
      } else if (action === "REJECT") {
        if (!isRecipient) {
          throw new AppError("Only the recipient owner can decline.", 403, "RECIPIENT_ONLY");
        }
        if (s.status !== "PENDING") {
          throw new AppError("Only pending proposals can be declined.", 400, "INVALID_TRANSITION");
        }
        nextStatus = "REJECTED";
        updates.status = nextStatus;
        updates.rejectionReason = reason || "Declined by owner";
      } else if (action === "CANCEL") {
        if (s.status !== "PENDING" && s.status !== "ACCEPTED") {
          throw new AppError("This swap can no longer be cancelled.", 400, "INVALID_TRANSITION");
        }
        if (s.status === "PENDING" && !isProposer) {
          throw new AppError("Only the proposer can cancel a pending proposal.", 403, "PROPOSER_ONLY");
        }
        nextStatus = "CANCELLED";
        updates.status = nextStatus;
        if (s.status === "ACCEPTED") {
          if (targetSnap.exists) tx.update(targetRef, { isAvailable: true, updatedAt: now });
          if (offeredSnap.exists) tx.update(offeredRef, { isAvailable: true, updatedAt: now });
        }
      } else if (action === "CONFIRM_EXCHANGE") {
        if (s.status !== "ACCEPTED") {
          throw new AppError(
            "Exchange can only be confirmed after acceptance.",
            400,
            "INVALID_TRANSITION"
          );
        }
        const propDone = Boolean(s.proposerConfirmed) || isProposer;
        const recDone = Boolean(s.recipientConfirmed) || isRecipient;

        if (isProposer) {
          if (s.proposerConfirmed) {
            throw new AppError("You already confirmed the exchange.", 409, "ALREADY_CONFIRMED");
          }
          updates.proposerConfirmed = true;
          updates.proposerConfirmedAt = now;
        }
        if (isRecipient) {
          if (s.recipientConfirmed) {
            throw new AppError("You already confirmed the exchange.", 409, "ALREADY_CONFIRMED");
          }
          updates.recipientConfirmed = true;
          updates.recipientConfirmedAt = now;
        }

        if (propDone && recDone) {
          nextStatus = "COMPLETED";
          updates.status = nextStatus;
          updates.completedAt = now;
        }
      }

      tx.update(swapRef, updates);
      const outboxVersion = commitCacheInvalidationInTx(tx, outboxIntent, now);

      return {
        swapId,
        nextStatus,
        proposerId: String(s.proposerId),
        proposerEmail: typeof s.proposerEmail === "string" ? s.proposerEmail : undefined,
        recipientId: String(s.recipientId),
        offeredItemName: String(s.offeredItemName ?? "Item"),
        targetItemName: String(s.targetItemName ?? "Item"),
        outboxVersion,
      };
    });

    await invalidatePublicCache("antlers3:public:items", {
      expectedOutboxVersion: outcome.outboxVersion,
    });

    const href = `/swaps/${swapId}`;
    if (action === "ACCEPT") {
      await createNotification({
        userId: outcome.proposerId,
        title: "Swap Proposal Accepted",
        body: `Your swap ("${outcome.offeredItemName}" ↔ "${outcome.targetItemName}") was accepted! Coordinate handoff in chat.`,
        href,
        eventKey: `swap_accepted:${swapId}`,
        emailTo: outcome.proposerEmail,
        emailSubject: `Antlers — Your swap proposal was accepted!`,
      });
    } else if (action === "REJECT") {
      await createNotification({
        userId: outcome.proposerId,
        title: "Swap Proposal Declined",
        body: `Your swap proposal for "${outcome.targetItemName}" was declined.`,
        href,
        eventKey: `swap_rejected:${swapId}`,
      });
    } else if (action === "CONFIRM_EXCHANGE" && outcome.nextStatus === "ACCEPTED") {
      const waitingUserId =
        session.uid === outcome.proposerId
          ? outcome.recipientId
          : outcome.proposerId;
      await createNotification({
        userId: waitingUserId,
        title: "Swap Exchange Confirmation Required",
        body: `Your counterparty confirmed physical exchange for "${outcome.offeredItemName}" ↔ "${outcome.targetItemName}". Please confirm to complete.`,
        href,
        eventKey: `swap_partial:${swapId}:${session.uid}`,
      });
    } else if (action === "CANCEL") {
      const counterpartyId =
        session.uid === outcome.proposerId
          ? outcome.recipientId
          : outcome.proposerId;
      await createNotification({
        userId: counterpartyId,
        title: "Swap Cancelled",
        body: `The swap proposal ("${outcome.offeredItemName}" ↔ "${outcome.targetItemName}") was cancelled.`,
        href,
        eventKey: `swap_cancel:${swapId}`,
      });
    } else if (action === "CONFIRM_EXCHANGE" && outcome.nextStatus === "COMPLETED") {
      await Promise.all([
        createNotification({
          userId: outcome.proposerId,
          title: "Swap Completed",
          body: `Both participants confirmed the exchange for "${outcome.targetItemName}".`,
          href,
          eventKey: `swap_completed:${swapId}`,
          emailTo: outcome.proposerEmail,
          emailSubject: `Antlers — Swap completed!`,
        }),
        createNotification({
          userId: outcome.recipientId,
          title: "Swap Completed",
          body: `Both participants confirmed the exchange for "${outcome.offeredItemName}".`,
          href,
          eventKey: `swap_completed:${swapId}`,
        }),
      ]);
    }

    return apiSuccess(
      { swapId, status: outcome.nextStatus },
      `Swap updated to ${outcome.nextStatus}.`
    );
  } catch (error) {
    return apiError(error);
  }
}
