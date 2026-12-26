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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { itemId } = await context.params;
    const input = await parseJsonBody(request, editItemSchema);

    const db = getAdminDb();
    const ref = db.collection("items").doc(itemId);
    const snap = await ref.get();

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

    const oldImages: Array<{ publicId?: string }> = Array.isArray(existing.images)
      ? (existing.images as Array<{ publicId?: string }>)
      : [];
    const oldPublicIds = new Set(
      oldImages.map((i) => i.publicId).filter((p): p is string => Boolean(p))
    );
    const newPublicIds = new Set(
      (input.images ?? []).map((i) => i.publicId)
    );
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

    // Editing substantive fields on an approved listing requires re-moderation
    const nextStatus =
      substantiveChanged && existing.status === "APPROVED"
        ? "PENDING"
        : existing.status;

    const now = new Date().toISOString();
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

    const outboxVersion = await db.runTransaction(async (tx) => {
      const outboxIntent = await prepareCacheInvalidationInTx(
        tx,
        "antlers3:public:items"
      );
      tx.update(ref, updates);
      return commitCacheInvalidationInTx(tx, outboxIntent, now);
    });

    // Clean up removed Cloudinary assets safely after Firestore update succeeds
    if (input.images !== undefined) {
      const removed = Array.from(oldPublicIds).filter((p) => !newPublicIds.has(p));
      await Promise.all(removed.map((pid) => deleteCloudinaryAsset(pid)));
    }

    await invalidatePublicCache("antlers3:public:items", {
      expectedOutboxVersion: outboxVersion,
    });

    return apiSuccess(
      { id: itemId, ...updates },
      nextStatus === "PENDING" && substantiveChanged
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
    const snap = await ref.get();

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

    // Block deletion while an active or approved borrow OR accepted swap exists
    const [activeBorrows, activeTargetSwaps, activeOfferedSwaps] =
      await Promise.all([
        db
          .collection("borrows")
          .where("itemId", "==", itemId)
          .where("status", "in", [
            "APPROVED",
            "ACTIVE",
            "RETURN_REQUESTED",
            "RETURN_INITIATED",
          ])
          .limit(1)
          .get(),
        db
          .collection("swaps")
          .where("targetItemId", "==", itemId)
          .where("status", "==", "ACCEPTED")
          .limit(1)
          .get(),
        db
          .collection("swaps")
          .where("offeredItemId", "==", itemId)
          .where("status", "==", "ACCEPTED")
          .limit(1)
          .get(),
      ]);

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

    const deleteNow = new Date().toISOString();
    const deleteOutboxVersion = await db.runTransaction(async (tx) => {
      const outboxIntent = await prepareCacheInvalidationInTx(
        tx,
        "antlers3:public:items"
      );
      tx.delete(ref);
      return commitCacheInvalidationInTx(tx, outboxIntent, deleteNow);
    });

    // Clean up associated Cloudinary assets
    const images = Array.isArray(existing.images)
      ? (existing.images as Array<{ publicId?: string }>)
      : [];
    await Promise.all(
      images
        .map((img) => img.publicId)
        .filter((pid): pid is string => Boolean(pid))
        .map((pid) => deleteCloudinaryAsset(pid))
    );

    await invalidatePublicCache("antlers3:public:items", {
      expectedOutboxVersion: deleteOutboxVersion,
    });

    return apiSuccess({ id: itemId, deleted: true }, "Listing deleted.");
  } catch (error) {
    return apiError(error);
  }
}
