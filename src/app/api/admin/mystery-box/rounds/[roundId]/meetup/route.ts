import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import { createNotification } from "@/lib/notifications/notify.server";

const meetupActionSchema = z.object({
  action: z.enum(["CHECK_IN", "COLLECT_ITEM", "DISTRIBUTE_ITEM", "MARK_EXCEPTION"]),
  targetUid: z.string().min(2).optional(),
  exchangeId: z.string().min(4).optional(),
  exceptionType: z
    .enum([
      "CONTRIBUTOR_NO_SHOW",
      "RECIPIENT_NO_SHOW",
      "ITEM_MISSING",
      "ITEM_DAMAGED",
      "ITEM_MISMATCH",
      "INCORRECT_DISTRIBUTION",
      "RECIPIENT_REFUSED",
      "CHECKIN_CORRECTION",
    ])
    .optional(),
  notes: z.string().trim().max(400).optional(),
});

/**
 * Admin-only physical meetup operations:
 * - CHECK_IN: marks a participant checked in at the venue.
 * - COLLECT_ITEM: records physical receipt of contributor's item & attaches anonymous code.
 * - DISTRIBUTE_ITEM: records handing the allocated item to the verified recipient.
 * - MARK_EXCEPTION: audited exception handling (no-show, damaged, mismatch, refused, correction).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { roundId } = await context.params;
    const input = await parseJsonBody(request, meetupActionSchema);

    const db = getAdminDb();
    const now = new Date().toISOString();

    if (input.action === "CHECK_IN") {
      if (!input.targetUid) {
        throw new AppError("targetUid is required for check-in.", 400, "MISSING_UID");
      }
      const partRef = db
        .collection("mysteryBoxParticipants")
        .doc(`${roundId}_${input.targetUid}`);
      const snap = await partRef.get();
      if (!snap.exists || snap.data()?.status !== "REGISTERED") {
        throw new AppError(
          "Only active registered participants can be checked in.",
          400,
          "PARTICIPANT_NOT_REGISTERED"
        );
      }

      await partRef.update({
        checkedInAt: now,
        checkedInBy: admin.uid,
        updatedAt: now,
      });
      await db.collection("mysteryBoxAuditLogs").doc().set({
        roundId,
        action: "MEETUP_CHECK_IN",
        actorUid: admin.uid,
        targetUid: input.targetUid,
        createdAt: now,
      });

      return apiSuccess({ targetUid: input.targetUid, checkedInAt: now }, "Participant checked in.");
    }

    if (!input.exchangeId) {
      throw new AppError("exchangeId is required.", 400, "MISSING_EXCHANGE_ID");
    }

    const exRef = db.collection("mysteryBoxExchanges").doc(input.exchangeId);

    const outcome = await db.runTransaction(async (tx) => {
      const exSnap = await tx.get(exRef);
      if (!exSnap.exists) {
        throw new AppError("Exchange record not found.", 404, "EXCHANGE_NOT_FOUND");
      }

      const ex = exSnap.data() ?? {};
      if (ex.roundId !== roundId) {
        throw new AppError("Exchange does not belong to this round.", 400, "ROUND_MISMATCH");
      }

      const updates: Record<string, unknown> = { updatedAt: now };
      let nextStatus = String(ex.status);

      let recoveredFromException = false;
      if (input.action === "COLLECT_ITEM") {
        if (ex.status === "ITEM_COLLECTED" || ex.status === "DISTRIBUTED" || ex.status === "COMPLETED") {
          throw new AppError("This item has already been collected.", 409, "ALREADY_COLLECTED");
        }
        if (ex.status === "EXCEPTION") {
          recoveredFromException = true;
          updates.exceptionType = "";
          updates.exceptionNotes = "";
        }
        nextStatus = "ITEM_COLLECTED";
        updates.status = nextStatus;
        updates.collectedAt = now;
        updates.collectedBy = admin.uid;
      } else if (input.action === "DISTRIBUTE_ITEM") {
        if (ex.status !== "ITEM_COLLECTED") {
          throw new AppError(
            "Item must be physically collected and verified before distribution.",
            400,
            "NOT_COLLECTED_YET"
          );
        }
        nextStatus = "DISTRIBUTED";
        updates.status = nextStatus;
        updates.distributedAt = now;
        updates.distributedBy = admin.uid;
      } else if (input.action === "MARK_EXCEPTION") {
        if (ex.status === "COMPLETED") {
          throw new AppError(
            "Cannot mark an already completed exchange as an exception.",
            409,
            "ALREADY_COMPLETED"
          );
        }
        if (!input.exceptionType) {
          throw new AppError("exceptionType is required.", 400, "MISSING_EXCEPTION_TYPE");
        }
        nextStatus = "EXCEPTION";
        updates.status = nextStatus;
        updates.exceptionType = input.exceptionType;
        updates.exceptionNotes = input.notes ?? "";
      }

      tx.update(exRef, updates);
      tx.set(db.collection("mysteryBoxAuditLogs").doc(), {
        roundId,
        action: `MEETUP_${input.action}`,
        actorUid: admin.uid,
        exchangeId: input.exchangeId,
        anonymousCode: String(ex.anonymousCode ?? ""),
        ...(recoveredFromException ? { recoveredFromException: true } : {}),
        ...(input.exceptionType ? { exceptionType: input.exceptionType } : {}),
        ...(input.notes ? { notes: input.notes } : {}),
        createdAt: now,
      });

      return {
        exchangeId: input.exchangeId,
        nextStatus,
        anonymousCode: String(ex.anonymousCode ?? ""),
        contributorUid: String(ex.contributorUid),
        recipientUid: String(ex.recipientUid),
      };
    });

    // Privacy-preserving notifications (NEVER leak contributor identity before COMPLETED)
    if (input.action === "COLLECT_ITEM") {
      await Promise.all([
        createNotification({
          userId: outcome.contributorUid,
          title: "Mystery Item Checked In",
          body: `Your contributed item has been verified and tagged (${outcome.anonymousCode}) at the meetup.`,
          href: `/games/mystery-box/${roundId}/my-box`,
          eventKey: `mb_collected_contrib:${outcome.exchangeId}`,
          category: "Mystery Box",
          statusLabel: "Checked In",
          statusTone: "mystery",
          ctaLabel: "View My Box",
          details: [
            { label: "Anonymous Tag", value: outcome.anonymousCode },
            { label: "Status", value: "Collected at Meetup Desk" },
          ],
        }),
        createNotification({
          userId: outcome.recipientUid,
          title: "Your Mystery Box Is Ready for Pickup!",
          body: `Item ${outcome.anonymousCode} is checked in at the meetup desk and ready for collection.`,
          href: `/games/mystery-box/${roundId}/reveal`,
          eventKey: `mb_ready_recipient:${outcome.exchangeId}`,
          category: "Mystery Box",
          statusLabel: "Ready for Pickup",
          statusTone: "mystery",
          ctaLabel: "View Pickup Details",
          details: [
            { label: "Pickup Tag", value: outcome.anonymousCode },
            { label: "Status", value: "Ready at Meetup Desk" },
          ],
        }),
      ]);
    } else if (input.action === "DISTRIBUTE_ITEM") {
      await createNotification({
        userId: outcome.recipientUid,
        title: "Confirm Receipt to Reveal Your Secret Contributor!",
        body: `Your Mystery Box (${outcome.anonymousCode}) has been handed to you. Confirm receipt now to unlock who contributed it!`,
        href: `/games/mystery-box/${roundId}/reveal`,
        eventKey: `mb_distributed:${outcome.exchangeId}`,
        category: "Mystery Box",
        statusLabel: "Action Needed",
        statusTone: "warning",
        ctaLabel: "Confirm Receipt",
        details: [
          { label: "Pickup Tag", value: outcome.anonymousCode },
          { label: "Next Step", value: "Confirm receipt to reveal contributor" },
        ],
      });
    }

    return apiSuccess(
      { exchangeId: outcome.exchangeId, status: outcome.nextStatus },
      `Meetup status updated to ${outcome.nextStatus}.`
    );
  } catch (error) {
    return apiError(error);
  }
}
