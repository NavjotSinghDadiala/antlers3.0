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

const borrowActionSchema = z.object({
  action: z.enum([
    "ACCEPT",
    "REJECT",
    "CANCEL",
    "CONFIRM_HANDOVER",
    "REQUEST_RETURN",
    "CONFIRM_RETURN",
  ]),
  reason: z.string().trim().max(400).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ borrowId: string }> }
) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const { borrowId } = await context.params;
    const { action, reason } = await parseJsonBody(request, borrowActionSchema);

    const db = getAdminDb();
    const borrowRef = db.collection("borrows").doc(borrowId);
    const now = new Date().toISOString();

    const outcome = await db.runTransaction(async (tx) => {
      const snap = await tx.get(borrowRef);
      if (!snap.exists) {
        throw new AppError("Borrow request not found.", 404, "BORROW_NOT_FOUND");
      }

      const b = snap.data() ?? {};
      const isLender = b.lenderId === session.uid;
      const isBorrower = b.borrowerId === session.uid;

      if (!isLender && !isBorrower) {
        throw new AppError(
          "You are not a participant in this transaction.",
          403,
          "FORBIDDEN"
        );
      }

      const itemId = String(b.itemId);
      const itemRef = db.collection("items").doc(itemId);
      const needsAvailabilityCheck =
        action === "CONFIRM_RETURN" || action === "CANCEL";

      const [
        itemSnap,
        outboxIntent,
        activeBorrowsSnap,
        activeTargetSwapsSnap,
        activeOfferedSwapsSnap,
      ] = await Promise.all([
        tx.get(itemRef),
        prepareCacheInvalidationInTx(tx, "antlers3:public:items"),
        needsAvailabilityCheck
          ? tx.get(
              db
                .collection("borrows")
                .where("itemId", "==", itemId)
                .where("status", "in", [
                  "APPROVED",
                  "ACTIVE",
                  "RETURN_REQUESTED",
                  "RETURN_INITIATED",
                ])
                .limit(5)
            )
          : Promise.resolve(null),
        needsAvailabilityCheck
          ? tx.get(
              db
                .collection("swaps")
                .where("targetItemId", "==", itemId)
                .where("status", "==", "ACCEPTED")
                .limit(1)
            )
          : Promise.resolve(null),
        needsAvailabilityCheck
          ? tx.get(
              db
                .collection("swaps")
                .where("offeredItemId", "==", itemId)
                .where("status", "==", "ACCEPTED")
                .limit(1)
            )
          : Promise.resolve(null),
      ]);
      const itemData = itemSnap.exists ? itemSnap.data() ?? {} : null;

      const hasOtherActiveReservation =
        Boolean(
          activeBorrowsSnap?.docs.some((doc) => doc.id !== borrowId)
        ) ||
        Boolean(activeTargetSwapsSnap && !activeTargetSwapsSnap.empty) ||
        Boolean(activeOfferedSwapsSnap && !activeOfferedSwapsSnap.empty);

      let nextStatus = String(b.status);
      const updates: Record<string, unknown> = { updatedAt: now };

      if (action === "ACCEPT") {
        if (!isLender) {
          throw new AppError("Only the item owner can accept requests.", 403, "OWNER_ONLY");
        }
        if (b.status !== "PENDING") {
          throw new AppError("Only pending requests can be accepted.", 400, "INVALID_TRANSITION");
        }
        if (!itemData || itemData.status !== "APPROVED" || itemData.isAvailable === false) {
          throw new AppError(
            "This item is no longer available to accept another request.",
            409,
            "ITEM_ALREADY_ALLOCATED"
          );
        }
        nextStatus = "APPROVED";
        updates.status = nextStatus;
        updates.acceptedAt = now;
        tx.update(itemRef, { isAvailable: false, updatedAt: now });
      } else if (action === "REJECT") {
        if (!isLender) {
          throw new AppError("Only the item owner can reject requests.", 403, "OWNER_ONLY");
        }
        if (b.status !== "PENDING") {
          throw new AppError("Only pending requests can be rejected.", 400, "INVALID_TRANSITION");
        }
        nextStatus = "REJECTED";
        updates.status = nextStatus;
        updates.rejectionReason = reason || "Declined by owner";
      } else if (action === "CANCEL") {
        if (!isBorrower) {
          throw new AppError("Only the borrower can cancel this request.", 403, "BORROWER_ONLY");
        }
        if (b.status !== "PENDING" && b.status !== "APPROVED") {
          throw new AppError(
            "Cannot cancel after physical handover is active.",
            400,
            "INVALID_TRANSITION"
          );
        }
        nextStatus = "CANCELLED";
        updates.status = nextStatus;
        if (b.status === "APPROVED" && itemSnap.exists && !hasOtherActiveReservation) {
          tx.update(itemRef, { isAvailable: true, updatedAt: now });
        }
      } else if (action === "CONFIRM_HANDOVER") {
        if (b.status !== "APPROVED") {
          throw new AppError(
            "Handover can only be confirmed on an accepted request.",
            400,
            "INVALID_TRANSITION"
          );
        }
        const lenderDone = Boolean(b.lenderConfirmedDelivery) || isLender;
        const borrowerDone = Boolean(b.borrowerConfirmedDelivery) || isBorrower;

        if (isLender) {
          if (b.lenderConfirmedDelivery) {
            throw new AppError("You already confirmed handover.", 409, "ALREADY_CONFIRMED");
          }
          updates.lenderConfirmedDelivery = true;
          updates.lenderConfirmedDeliveryAt = now;
        }
        if (isBorrower) {
          if (b.borrowerConfirmedDelivery) {
            throw new AppError("You already confirmed handover.", 409, "ALREADY_CONFIRMED");
          }
          updates.borrowerConfirmedDelivery = true;
          updates.borrowerConfirmedDeliveryAt = now;
        }
        if (lenderDone && borrowerDone) {
          nextStatus = "ACTIVE";
          updates.status = nextStatus;
          updates.handoverCompletedAt = now;
        }
      } else if (action === "REQUEST_RETURN") {
        if (!isBorrower) {
          throw new AppError("Only the borrower can initiate a return.", 403, "BORROWER_ONLY");
        }
        if (b.status !== "ACTIVE") {
          throw new AppError("Only active borrowings can request a return.", 400, "INVALID_TRANSITION");
        }
        nextStatus = "RETURN_REQUESTED";
        updates.status = nextStatus;
        if (reason) updates.returnNotes = reason;
      } else if (action === "CONFIRM_RETURN") {
        if (b.status !== "RETURN_REQUESTED" && b.status !== "RETURN_INITIATED") {
          throw new AppError(
            "Return confirmation requires an initiated return.",
            400,
            "INVALID_TRANSITION"
          );
        }
        const lenderRet = Boolean(b.lenderConfirmedReturn) || isLender;
        const borrowerRet = Boolean(b.borrowerConfirmedReturn) || isBorrower;

        if (isLender) {
          if (b.lenderConfirmedReturn) {
            throw new AppError("You already confirmed return.", 409, "ALREADY_CONFIRMED");
          }
          updates.lenderConfirmedReturn = true;
          updates.lenderConfirmedReturnAt = now;
        }
        if (isBorrower) {
          if (b.borrowerConfirmedReturn) {
            throw new AppError("You already confirmed return.", 409, "ALREADY_CONFIRMED");
          }
          updates.borrowerConfirmedReturn = true;
          updates.borrowerConfirmedReturnAt = now;
        }
        if (lenderRet && borrowerRet) {
          nextStatus = "RETURNED";
          updates.status = nextStatus;
          updates.returnedAt = now;
          if (itemSnap.exists && !hasOtherActiveReservation) {
            tx.update(itemRef, { isAvailable: true, updatedAt: now });
          }
        } else {
          nextStatus = "RETURN_INITIATED";
          updates.status = nextStatus;
        }
      }

      tx.update(borrowRef, updates);
      const outboxVersion = commitCacheInvalidationInTx(tx, outboxIntent, now);

      const itemImageUrl =
        itemData && typeof itemData.imageUrl === "string" && itemData.imageUrl.trim()
          ? itemData.imageUrl.trim()
          : itemData &&
              Array.isArray(itemData.images) &&
              typeof (itemData.images as Array<{ secureUrl?: string }>)[0]?.secureUrl === "string"
            ? (itemData.images as Array<{ secureUrl?: string }>)[0].secureUrl
            : undefined;

      return {
        borrowId,
        itemId,
        itemImageUrl,
        nextStatus,
        itemName: String(b.itemName ?? "Shared Item"),
        borrowerId: String(b.borrowerId),
        borrowerEmail: typeof b.borrowerEmail === "string" ? b.borrowerEmail : undefined,
        lenderId: String(b.lenderId),
        outboxVersion,
      };
    });

    await invalidatePublicCache("antlers3:public:items", {
      expectedOutboxVersion: outcome.outboxVersion,
    });

    // Emit milestone notifications + branded Gmail emails post-commit
    const href = `/borrows/${borrowId}`;
    const itemVisual = {
      itemImageUrl: outcome.itemImageUrl,
      itemImageAlt: outcome.itemName,
      itemHref: `/items/${outcome.itemId}`,
    };
    if (action === "ACCEPT") {
      await createNotification({
        userId: outcome.borrowerId,
        title: "Borrow Request Accepted",
        body: `Your request for "${outcome.itemName}" was accepted. Open the thread to coordinate pickup and confirm handover.`,
        href,
        eventKey: `borrow_accept:${borrowId}`,
        emailTo: outcome.borrowerEmail,
        emailSubject: `Antlers — Accepted: ${outcome.itemName}`,
        category: "Borrowing",
        statusLabel: "Accepted",
        statusTone: "success",
        ctaLabel: "Coordinate Pickup",
        ...itemVisual,
        details: [
          { label: "Item", value: outcome.itemName },
          { label: "Status", value: "Approved — Ready for Handover" },
          { label: "Next Step", value: "Arrange pickup & confirm handover" },
        ],
      });
    } else if (action === "REJECT") {
      await createNotification({
        userId: outcome.borrowerId,
        title: "Borrow Request Declined",
        body: `Your request for "${outcome.itemName}" was declined by the owner.`,
        href,
        eventKey: `borrow_reject:${borrowId}`,
        emailTo: outcome.borrowerEmail,
        emailSubject: `Antlers — Request declined: ${outcome.itemName}`,
        category: "Borrowing",
        statusLabel: "Declined",
        statusTone: "danger",
        ctaLabel: "View Request",
        ...itemVisual,
        details: [
          { label: "Item", value: outcome.itemName },
          { label: "Status", value: "Declined" },
        ],
      });
    } else if (action === "CONFIRM_HANDOVER" && outcome.nextStatus === "ACTIVE") {
      await Promise.all([
        createNotification({
          userId: outcome.borrowerId,
          title: "Handover Completed",
          body: `"${outcome.itemName}" is now active in your borrowings.`,
          href,
          eventKey: `handover_done:${borrowId}`,
          emailTo: outcome.borrowerEmail,
          category: "Borrowing",
          statusLabel: "Active",
          statusTone: "success",
          ctaLabel: "Open Borrow Thread",
          ...itemVisual,
          details: [
            { label: "Item", value: outcome.itemName },
            { label: "Status", value: "Active Borrow" },
          ],
        }),
        createNotification({
          userId: outcome.lenderId,
          title: "Handover Completed",
          body: `Both parties confirmed handover for "${outcome.itemName}".`,
          href,
          eventKey: `handover_done:${borrowId}`,
          category: "Lending",
          statusLabel: "Active",
          statusTone: "success",
          ctaLabel: "Open Borrow Thread",
          ...itemVisual,
          details: [
            { label: "Item", value: outcome.itemName },
            { label: "Status", value: "Handed Over" },
          ],
        }),
      ]);
    } else if (action === "CONFIRM_HANDOVER" && outcome.nextStatus === "APPROVED") {
      const waitingUserId =
        session.uid === outcome.lenderId ? outcome.borrowerId : outcome.lenderId;
      await createNotification({
        userId: waitingUserId,
        title: "Confirm Handover",
        body: `Your counterparty confirmed physical handover for "${outcome.itemName}". Confirm receipt to activate the borrow.`,
        href,
        eventKey: `handover_partial:${borrowId}:${session.uid}`,
        category: "Borrowing",
        statusLabel: "Action Needed",
        statusTone: "warning",
        ctaLabel: "Confirm Handover",
        ...itemVisual,
        details: [
          { label: "Item", value: outcome.itemName },
          { label: "Next Step", value: "Confirm physical handover" },
        ],
      });
    } else if (action === "CANCEL") {
      await createNotification({
        userId: outcome.lenderId,
        title: "Borrow Request Cancelled",
        body: `The borrow request for "${outcome.itemName}" was cancelled by the borrower.`,
        href,
        eventKey: `borrow_cancel:${borrowId}`,
        category: "Lending",
        statusLabel: "Cancelled",
        statusTone: "danger",
        ctaLabel: "View Request",
        ...itemVisual,
        details: [
          { label: "Item", value: outcome.itemName },
          { label: "Status", value: "Cancelled" },
        ],
      });
    } else if (action === "REQUEST_RETURN") {
      await createNotification({
        userId: outcome.lenderId,
        title: "Return Requested",
        body: `The borrower is ready to return "${outcome.itemName}".`,
        href,
        eventKey: `return_requested:${borrowId}`,
        category: "Lending",
        statusLabel: "Return Requested",
        statusTone: "warning",
        ctaLabel: "Coordinate Return",
        ...itemVisual,
        details: [
          { label: "Item", value: outcome.itemName },
          { label: "Next Step", value: "Confirm return handoff" },
        ],
      });
    } else if (action === "CONFIRM_RETURN" && outcome.nextStatus === "RETURN_INITIATED") {
      const waitingUserId =
        session.uid === outcome.lenderId ? outcome.borrowerId : outcome.lenderId;
      await createNotification({
        userId: waitingUserId,
        title: "Confirm Return",
        body: `Your counterparty confirmed return for "${outcome.itemName}". Confirm to complete the transaction.`,
        href,
        eventKey: `return_partial:${borrowId}:${session.uid}`,
        category: "Borrowing",
        statusLabel: "Action Needed",
        statusTone: "warning",
        ctaLabel: "Confirm Return",
        ...itemVisual,
        details: [
          { label: "Item", value: outcome.itemName },
          { label: "Next Step", value: "Confirm return completion" },
        ],
      });
    } else if (action === "CONFIRM_RETURN" && outcome.nextStatus === "RETURNED") {
      await Promise.all([
        createNotification({
          userId: outcome.borrowerId,
          title: "Return Completed",
          body: `Both parties confirmed return for "${outcome.itemName}". Thank you for sharing responsibly.`,
          href,
          eventKey: `return_done:${borrowId}`,
          emailTo: outcome.borrowerEmail,
          emailSubject: `Antlers — Return completed: ${outcome.itemName}`,
          category: "Borrowing",
          statusLabel: "Returned",
          statusTone: "success",
          ctaLabel: "View Summary",
          ...itemVisual,
          details: [
            { label: "Item", value: outcome.itemName },
            { label: "Status", value: "Returned & Completed" },
          ],
        }),
        createNotification({
          userId: outcome.lenderId,
          title: "Item Returned & Available",
          body: `"${outcome.itemName}" has been returned and is available again on Antlers.`,
          href,
          eventKey: `return_done:${borrowId}`,
          emailSubject: `Antlers — Item returned: ${outcome.itemName}`,
          category: "Lending",
          statusLabel: "Returned",
          statusTone: "success",
          ctaLabel: "Manage Listing",
          ...itemVisual,
          details: [
            { label: "Item", value: outcome.itemName },
            { label: "Availability", value: "Available" },
          ],
        }),
      ]);
    }

    return apiSuccess(
      { borrowId, status: outcome.nextStatus },
      `Transaction updated to ${outcome.nextStatus}.`
    );
  } catch (error) {
    return apiError(error);
  }
}
