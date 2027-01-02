import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import { createNotification } from "@/lib/notifications/notify.server";

const createBorrowSchema = z.object({
  itemId: z.string().min(4),
  message: z
    .string()
    .trim()
    .min(5, "Please include a short note for the owner.")
    .max(500),
  durationDays: z.number().int().min(1).max(60).optional(),
  pickupLocation: z.string().trim().max(160).optional(),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    await enforceRateLimit({
      scope: "borrow-create",
      identifier: session.uid,
      limit: 20,
      windowSeconds: 600,
    });
    const input = await parseJsonBody(request, createBorrowSchema);

    const db = getAdminDb();
    const itemRef = db.collection("items").doc(input.itemId);
    const now = new Date().toISOString();

    const created = await db.runTransaction(async (tx) => {
      const itemSnap = await tx.get(itemRef);
      if (!itemSnap.exists) {
        throw new AppError("Listing not found.", 404, "ITEM_NOT_FOUND");
      }

      const item = itemSnap.data() ?? {};
      if (item.status !== "APPROVED") {
        throw new AppError(
          "This listing is not approved for borrowing.",
          400,
          "ITEM_NOT_APPROVED"
        );
      }

      if (item.isAvailable === false) {
        throw new AppError(
          "This item is currently unavailable.",
          409,
          "ITEM_UNAVAILABLE"
        );
      }

      if (item.ownerId === session.uid) {
        throw new AppError(
          "You cannot submit a borrow request for your own listing.",
          400,
          "SELF_BORROW_FORBIDDEN"
        );
      }

      // Prevent duplicate pending/active request by the same borrower for the same item
      const duplicateSnap = await tx.get(
        db
          .collection("borrows")
          .where("itemId", "==", input.itemId)
          .where("borrowerId", "==", session.uid)
          .where("status", "in", ["PENDING", "APPROVED", "ACTIVE", "RETURN_REQUESTED"])
          .limit(1)
      );

      if (!duplicateSnap.empty) {
        throw new AppError(
          "You already have an active or pending request for this item.",
          409,
          "DUPLICATE_BORROW_REQUEST"
        );
      }

      const borrowRef = db.collection("borrows").doc();
      const itemImageUrl =
        typeof item.imageUrl === "string" && item.imageUrl.trim()
          ? item.imageUrl.trim()
          : Array.isArray(item.images) &&
              typeof (item.images as Array<{ secureUrl?: string }>)[0]?.secureUrl === "string"
            ? (item.images as Array<{ secureUrl?: string }>)[0].secureUrl
            : undefined;

      const record = {
        itemId: input.itemId,
        itemName: String(item.name ?? "Shared Item"),
        itemCategory: String(item.category ?? "others"),
        ...(itemImageUrl ? { itemImageUrl } : {}),
        borrowerId: session.uid,
        borrowerName: session.displayName,
        borrowerEmail: session.email,
        lenderId: String(item.ownerId),
        lenderName: String(item.ownerUsername ?? "Owner"),
        status: "PENDING",
        message: input.message,
        ...(input.durationDays ? { durationDays: input.durationDays } : {}),
        ...(input.pickupLocation ? { pickupLocation: input.pickupLocation } : {}),
        lenderConfirmedDelivery: false,
        borrowerConfirmedDelivery: false,
        lenderConfirmedReturn: false,
        borrowerConfirmedReturn: false,
        createdAt: now,
        updatedAt: now,
      };

      tx.set(borrowRef, record);
      return { id: borrowRef.id, itemImageUrl, ...record };
    });

    // Notify lender after transaction succeeds (in-app + branded Gmail email)
    await createNotification({
      userId: created.lenderId,
      title: "New Borrow Request",
      body: `${session.displayName} requested to borrow "${created.itemName}".`,
      href: `/borrows/${created.id}`,
      eventKey: `borrow_created:${created.id}`,
      category: "Borrow Request",
      statusLabel: "Action Needed",
      statusTone: "warning",
      ctaLabel: "Review Request",
      itemImageUrl: created.itemImageUrl,
      itemImageAlt: created.itemName,
      itemHref: `/items/${created.itemId}`,
      details: [
        { label: "Item", value: created.itemName },
        { label: "Requested By", value: session.displayName },
        ...(created.durationDays
          ? [{ label: "Duration", value: `${created.durationDays} days` }]
          : []),
        { label: "Status", value: "Pending Approval" },
      ],
    });

    return apiSuccess(created, "Borrow request submitted.", 201);
  } catch (error) {
    return apiError(error);
  }
}
