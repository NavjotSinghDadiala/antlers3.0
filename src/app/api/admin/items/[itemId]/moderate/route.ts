import { z } from "zod";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  commitCacheInvalidationInTx,
  prepareCacheInvalidationInTx,
} from "@/lib/integrations/cache-outbox.server";
import { invalidatePublicCache } from "@/lib/integrations/redis";
import { createNotification } from "@/lib/notifications/notify.server";

const moderateItemSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  rejectionReason: z.string().trim().max(400).optional(),
});

function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return;
  try {
    if (new URL(origin).host !== host) {
      throw new AppError("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("Invalid request origin.", 403, "INVALID_ORIGIN");
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { itemId } = await context.params;
    const { decision, rejectionReason } = await parseJsonBody(
      request,
      moderateItemSchema
    );

    const db = getAdminDb();
    const itemRef = db.collection("items").doc(itemId);
    const now = new Date().toISOString();
    const nextStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";

    const { existing, outboxVersion } = await db.runTransaction(async (tx) => {
      const [snap, outboxIntent] = await Promise.all([
        tx.get(itemRef),
        prepareCacheInvalidationInTx(tx, "antlers3:public:items"),
      ]);

      if (!snap.exists) {
        throw new AppError("Listing not found.", 404, "ITEM_NOT_FOUND");
      }

      const data = snap.data() ?? {};

      tx.update(itemRef, {
        status: nextStatus,
        rejectionReason:
          decision === "REJECT" ? rejectionReason || "Rejected by moderator" : null,
        moderatedBy: admin.uid,
        moderatedAt: now,
        updatedAt: now,
      });

      const version = commitCacheInvalidationInTx(tx, outboxIntent, now);
      return { existing: data, outboxVersion: version };
    });

    await invalidatePublicCache("antlers3:public:items", {
      expectedOutboxVersion: outboxVersion,
    });

    if (typeof existing.ownerId === "string" && existing.ownerId) {
      const ownerSnap = await db.collection("users").doc(existing.ownerId).get().catch(() => null);
      const ownerEmail =
        ownerSnap?.exists && typeof ownerSnap.data()?.email === "string"
          ? String(ownerSnap.data()?.email)
          : undefined;
      const itemName = String(existing.name ?? "your listing");

      const prevUpdatedAt = String(existing.updatedAt ?? "init");
      await createNotification({
        userId: existing.ownerId,
        title: decision === "APPROVE" ? "Listing Approved" : "Listing Rejected",
        body:
          decision === "APPROVE"
            ? `"${itemName}" is now live on Antlers Discover.`
            : `"${itemName}" was rejected: ${rejectionReason || "Does not meet listing guidelines."}`,
        href: decision === "APPROVE" ? `/items/${itemId}` : "/dashboard?intent=lend",
        eventKey: `item_moderated:${itemId}:${nextStatus}:${prevUpdatedAt}`,
        emailTo: ownerEmail,
        emailSubject:
          decision === "APPROVE"
            ? `Antlers — "${itemName}" is now live!`
            : `Antlers — Update on "${itemName}"`,
        category: "Listing Moderation",
        statusLabel: decision === "APPROVE" ? "Approved" : "Rejected",
        statusTone: decision === "APPROVE" ? "success" : "danger",
        ctaLabel: decision === "APPROVE" ? "View Live Listing" : "Manage Listings",
        itemImageUrl: typeof existing.imageUrl === "string" ? existing.imageUrl : undefined,
        itemImageAlt: itemName,
        itemHref: `/items/${itemId}`,
        details: [
          { label: "Item", value: itemName },
          {
            label: "Status",
            value: decision === "APPROVE" ? "Approved & Live" : "Rejected",
          },
          ...(decision === "REJECT" && rejectionReason
            ? [{ label: "Reason", value: rejectionReason }]
            : []),
        ],
      });
    }

    return apiSuccess(
      { itemId, status: nextStatus, updatedAt: now },
      decision === "APPROVE"
        ? "Listing approved and published."
        : "Listing rejected."
    );
  } catch (error) {
    return apiError(error);
  }
}
