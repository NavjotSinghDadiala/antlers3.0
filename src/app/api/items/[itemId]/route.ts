import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import { deleteCloudinaryAsset } from "@/lib/integrations/cloudinary";
import { invalidatePublicCache } from "@/lib/integrations/redis";

const editItemSchema = z.object({
  name: z.string().trim().min(3).max(100).optional(),
  description: z.string().trim().min(10).max(1200).optional(),
  location: z.string().trim().min(2).max(120).optional(),
  isAvailable: z.boolean().optional(),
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

    const substantiveChanged =
      (input.name !== undefined && input.name !== existing.name) ||
      (input.description !== undefined &&
        input.description !== existing.description);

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
    if (input.location !== undefined) updates.location = input.location;
    if (input.isAvailable !== undefined) updates.isAvailable = input.isAvailable;

    await ref.update(updates);
    await invalidatePublicCache("antlers3:public:items");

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

    // Block deletion while an active or approved borrow exists
    const activeBorrows = await db
      .collection("borrows")
      .where("itemId", "==", itemId)
      .where("status", "in", ["APPROVED", "ACTIVE", "RETURN_REQUESTED", "RETURN_INITIATED"])
      .limit(1)
      .get();

    if (!activeBorrows.empty) {
      throw new AppError(
        "Cannot delete an item while it has an active borrowing transaction.",
        409,
        "ACTIVE_BORROW_EXISTS"
      );
    }

    await ref.delete();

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

    await invalidatePublicCache("antlers3:public:items");

    return apiSuccess({ id: itemId, deleted: true }, "Listing deleted.");
  } catch (error) {
    return apiError(error);
  }
}
