import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  deleteCloudinaryAsset,
  isTrustedCloudinaryUrl,
} from "@/lib/integrations/cloudinary";
import {
  commitCacheInvalidationInTx,
  prepareCacheInvalidationInTx,
} from "@/lib/integrations/cache-outbox.server";
import { invalidatePublicCache } from "@/lib/integrations/redis";

const uploadedImageSchema = z.object({
  secureUrl: z.string().url(),
  publicId: z.string().min(3).max(240),
});

const editItemSchema = z.object({
  name: z.string().trim().min(3).max(100).optional(),
  description: z.string().trim().min(10).max(1200).optional(),
  category: z
    .enum([
      "electronics",
      "books",
      "tools",
      "sports_equipment",
      "musical_instruments",
      "event_props",
      "outdoor_gear",
      "home_essentials",
      "others",
    ])
    .optional(),
  location: z.string().trim().min(2).max(120).optional(),
  condition: z.string().trim().max(80).optional(),
  maxDurationDays: z.number().int().min(1).max(90).optional(),
  isAvailable: z.boolean().optional(),
  images: z.array(uploadedImageSchema).min(1).max(4).optional(),
});

const ACTIVE_BORROW_STATUSES = [
  "APPROVED",
  "ACTIVE",
  "RETURN_REQUESTED",
  "RETURN_INITIATED",
];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { itemId } = await context.params;
    const input = await parseJsonBody(request, editItemSchema);

    if (input.images) {
      for (const img of input.images) {
        if (!isTrustedCloudinaryUrl(img.secureUrl)) {
          throw new AppError(
            "Untrusted image URL rejected.",
            400,
            "UNTRUSTED_IMAGE_URL"
          );
        }
      }
    }

    const db = getAdminDb();
    const ref = db.collection("items").doc(itemId);
    const now = new Date().toISOString();

    const activeBorrowsQuery = db
      .collection("borrows")
      .where("itemId", "==", itemId)
      .where("status", "in", ACTIVE_BORROW_STATUSES)
      .limit(1);
    const activeTargetSwapsQuery = db
      .collection("swaps")
      .where("targetItemId", "==", itemId)
      .where("status", "==", "ACCEPTED")
      .limit(1);
    const activeOfferedSwapsQuery = db
      .collection("swaps")
      .where("offeredItemId", "==", itemId)
      .where("status", "==", "ACCEPTED")
      .limit(1);

    const outcome = await db.runTransaction(async (tx) => {
      // ALL reads first (strict Firestore transaction ordering + conflict tracking on itemRef & active queries)
      const [
        snap,
        activeBorrows,
        activeTargetSwaps,
        activeOfferedSwaps,
        outboxIntent,
      ] = await Promise.all([
        tx.get(ref),
        tx.get(activeBorrowsQuery),
        tx.get(activeTargetSwapsQuery),
        tx.get(activeOfferedSwapsQuery),
        prepareCacheInvalidationInTx(tx, "antlers3:public:items"),
      ]);

      if (!snap.exists) {
        throw new AppError("Listing not found.", 404, "ITEM_NOT_FOUND");
      }

      const existing = snap.data() ?? {};
      if (existing.ownerId !== session.uid) {
        throw new AppError(
          "Only the listing owner can edit this item.",
          403,
          "NOT_ITEM_OWNER"
        );
      }

      const hasActiveTransaction =
        !activeBorrows.empty ||
        !activeTargetSwaps.empty ||
        !activeOfferedSwaps.empty;

      const oldImages: Array<{ publicId?: string }> = Array.isArray(existing.images)
        ? (existing.images as Array<{ publicId?: string }>)
        : [];
      const oldPublicIds = new Set(
        oldImages.map((i) => i.publicId).filter((p): p is string => Boolean(p))
      );
      const newPublicIds = new Set((input.images ?? []).map((i) => i.publicId));
      const imagesChanged =
        input.images !== undefined &&
        (oldPublicIds.size !== newPublicIds.size ||
          Array.from(oldPublicIds).some((p) => !newPublicIds.has(p)));

      const substantiveChanged =
        (input.name !== undefined && input.name !== existing.name) ||
        (input.description !== undefined &&
          input.description !== existing.description) ||
        (input.category !== undefined && input.category !== existing.category) ||
        imagesChanged;

      // Prevent marking an actively borrowed/swapped item available or demoting it to PENDING
      if (hasActiveTransaction && input.isAvailable === true) {
        throw new AppError(
          "Cannot mark this item available while an active borrow or accepted swap exists.",
          409,
          "ACTIVE_TRANSACTION_EXISTS"
        );
      }
      if (hasActiveTransaction && substantiveChanged && existing.status === "APPROVED") {
        throw new AppError(
          "Cannot edit core listing details while an active borrow or accepted swap exists.",
          409,
          "ACTIVE_TRANSACTION_EXISTS"
        );
      }

      // Editing substantive fields on an approved listing requires re-moderation
      const nextStatus =
        substantiveChanged && existing.status === "APPROVED"
          ? "PENDING"
          : existing.status;

      const updates: Record<string, unknown> = {
        updatedAt: now,
        status: nextStatus,
      };

      if (input.name !== undefined) updates.name = input.name;
      if (input.description !== undefined) updates.description = input.description;
      if (input.category !== undefined) updates.category = input.category;
      if (input.location !== undefined) updates.location = input.location;
      if (input.condition !== undefined) updates.condition = input.condition;
      if (input.maxDurationDays !== undefined) {
        updates.maxDurationDays = input.maxDurationDays;
      }
      if (input.isAvailable !== undefined) updates.isAvailable = input.isAvailable;
      if (input.images !== undefined) {
        updates.images = input.images;
        updates.imageUrl = input.images[0].secureUrl;
      }

      tx.update(ref, updates);
      const outboxVersion = commitCacheInvalidationInTx(tx, outboxIntent, now);

      const removedPublicIds =
        input.images !== undefined
          ? Array.from(oldPublicIds).filter((p) => !newPublicIds.has(p))
          : [];

      return {
        updates,
        nextStatus,
        substantiveChanged,
        outboxVersion,
        removedPublicIds,
      };
    });

    // Clean up removed Cloudinary assets safely after Firestore transaction succeeds
    if (outcome.removedPublicIds.length > 0) {
      await Promise.all(
        outcome.removedPublicIds.map((pid) => deleteCloudinaryAsset(pid))
      );
    }

    await invalidatePublicCache("antlers3:public:items", {
      expectedOutboxVersion: outcome.outboxVersion,
    });

    return apiSuccess(
      { id: itemId, ...outcome.updates },
      outcome.nextStatus === "PENDING" && outcome.substantiveChanged
        ? "Listing updated and queued for re-approval."
        : "Listing updated."
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { itemId } = await context.params;

    const db = getAdminDb();
    const ref = db.collection("items").doc(itemId);
    const deleteNow = new Date().toISOString();

    const activeBorrowsQuery = db
      .collection("borrows")
      .where("itemId", "==", itemId)
      .where("status", "in", ACTIVE_BORROW_STATUSES)
      .limit(1);
    const activeTargetSwapsQuery = db
      .collection("swaps")
      .where("targetItemId", "==", itemId)
      .where("status", "==", "ACCEPTED")
      .limit(1);
    const activeOfferedSwapsQuery = db
      .collection("swaps")
      .where("offeredItemId", "==", itemId)
      .where("status", "==", "ACCEPTED")
      .limit(1);

    const outcome = await db.runTransaction(async (tx) => {
      // ALL reads inside tx so Firestore detects concurrent borrow/swap acceptance conflicts
      const [
        snap,
        activeBorrows,
        activeTargetSwaps,
        activeOfferedSwaps,
        outboxIntent,
      ] = await Promise.all([
        tx.get(ref),
        tx.get(activeBorrowsQuery),
        tx.get(activeTargetSwapsQuery),
        tx.get(activeOfferedSwapsQuery),
        prepareCacheInvalidationInTx(tx, "antlers3:public:items"),
      ]);

      if (!snap.exists) {
        throw new AppError("Listing not found.", 404, "ITEM_NOT_FOUND");
      }

      const existing = snap.data() ?? {};
      if (existing.ownerId !== session.uid && !session.isAdmin) {
        throw new AppError(
          "You do not have permission to delete this listing.",
          403,
          "FORBIDDEN"
        );
      }

      if (!activeBorrows.empty) {
        throw new AppError(
          "Cannot delete an item while it has an active borrowing transaction.",
          409,
          "ACTIVE_BORROW_EXISTS"
        );
      }

      if (!activeTargetSwaps.empty || !activeOfferedSwaps.empty) {
        throw new AppError(
          "Cannot delete an item while it is reserved in an accepted swap.",
          409,
          "ACTIVE_SWAP_EXISTS"
        );
      }

      tx.delete(ref);
      const deleteOutboxVersion = commitCacheInvalidationInTx(
        tx,
        outboxIntent,
        deleteNow
      );

      const images = Array.isArray(existing.images)
        ? (existing.images as Array<{ publicId?: string }>)
        : [];
      const publicIds = images
        .map((img) => img.publicId)
        .filter((pid): pid is string => Boolean(pid));

      return { deleteOutboxVersion, publicIds };
    });

    // Clean up associated Cloudinary assets post-commit
    if (outcome.publicIds.length > 0) {
      await Promise.all(
        outcome.publicIds.map((pid) => deleteCloudinaryAsset(pid))
      );
    }

    await invalidatePublicCache("antlers3:public:items", {
      expectedOutboxVersion: outcome.deleteOutboxVersion,
    });

    return apiSuccess({ id: itemId, deleted: true }, "Listing deleted.");
  } catch (error) {
    return apiError(error);
  }
}
