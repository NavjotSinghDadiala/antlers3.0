import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import { createNotification } from "@/lib/notifications/notify.server";

const createSwapSchema = z.object({
  targetItemId: z.string().min(4),
  offeredItemId: z.string().min(4),
  message: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    await enforceRateLimit({
      scope: "swap-create",
      identifier: session.uid,
      limit: 20,
      windowSeconds: 600,
    });
    const input = await parseJsonBody(request, createSwapSchema);

    if (input.targetItemId === input.offeredItemId) {
      throw new AppError(
        "Cannot propose swapping an item with itself.",
        400,
        "SAME_ITEM_SWAP"
      );
    }

    const db = getAdminDb();
    const targetRef = db.collection("items").doc(input.targetItemId);
    const offeredRef = db.collection("items").doc(input.offeredItemId);
    const now = new Date().toISOString();

    const created = await db.runTransaction(async (tx) => {
      const [targetSnap, offeredSnap] = await Promise.all([
        tx.get(targetRef),
        tx.get(offeredRef),
      ]);

      if (!targetSnap.exists || !offeredSnap.exists) {
        throw new AppError("One or both items were not found.", 404, "ITEM_NOT_FOUND");
      }

      const target = targetSnap.data() ?? {};
      const offered = offeredSnap.data() ?? {};

      if (offered.ownerId !== session.uid) {
        throw new AppError(
          "You can only offer an item that you own.",
          403,
          "NOT_OFFERED_ITEM_OWNER"
        );
      }

      if (target.ownerId === session.uid) {
        throw new AppError(
          "You cannot propose a swap with yourself.",
          400,
          "SELF_SWAP_FORBIDDEN"
        );
      }

      if (target.status !== "APPROVED" || offered.status !== "APPROVED") {
        throw new AppError(
          "Both items must be approved before proposing a swap.",
          400,
          "ITEMS_NOT_APPROVED"
        );
      }

      if (target.isAvailable === false || offered.isAvailable === false) {
        throw new AppError(
          "Both items must currently be available to propose a swap.",
          409,
          "ITEMS_UNAVAILABLE"
        );
      }

      // Prevent duplicate pending/accepted proposal between same offered & target items
      const dupSnap = await tx.get(
        db
          .collection("swaps")
          .where("proposerId", "==", session.uid)
          .where("targetItemId", "==", input.targetItemId)
          .where("offeredItemId", "==", input.offeredItemId)
          .where("status", "in", ["PENDING", "ACCEPTED"])
          .limit(1)
      );
      if (!dupSnap.empty) {
        throw new AppError(
          "An active swap proposal already exists for these items.",
          409,
          "DUPLICATE_SWAP_PROPOSAL"
        );
      }

      const swapRef = db.collection("swaps").doc();
      const record = {
        proposerId: session.uid,
        proposerName: session.displayName,
        proposerEmail: session.email,
        recipientId: String(target.ownerId),
        recipientName: String(target.ownerUsername ?? "Owner"),
        offeredItemId: input.offeredItemId,
        offeredItemName: String(offered.name ?? "Offered Item"),
        offeredItemImage: String(offered.imageUrl ?? ""),
        targetItemId: input.targetItemId,
        targetItemName: String(target.name ?? "Target Item"),
        targetItemImage: String(target.imageUrl ?? ""),
        message: input.message || "Would you like to swap these items?",
        status: "PENDING",
        proposerConfirmed: false,
        recipientConfirmed: false,
        createdAt: now,
        updatedAt: now,
      };

      tx.set(swapRef, record);
      return { id: swapRef.id, ...record };
    });

    await createNotification({
      userId: created.recipientId,
      title: "New Swap Proposal",
      body: `${session.displayName} offered "${created.offeredItemName}" in exchange for "${created.targetItemName}".`,
      href: `/swaps/${created.id}`,
      eventKey: `swap_created:${created.id}`,
      category: "Item Swaps",
      statusLabel: "Action Needed",
      statusTone: "warning",
      ctaLabel: "Review Swap Proposal",
      itemImageUrl: created.offeredItemImage || undefined,
      itemImageAlt: created.offeredItemName,
      itemHref: `/items/${created.offeredItemId}`,
      details: [
        { label: "Offered Item", value: created.offeredItemName },
        { label: "Your Item", value: created.targetItemName },
        { label: "Proposed By", value: session.displayName },
        { label: "Status", value: "Pending Response" },
      ],
    });

    return apiSuccess(created, "Swap proposal sent.", 201);
  } catch (error) {
    return apiError(error);
  }
}
