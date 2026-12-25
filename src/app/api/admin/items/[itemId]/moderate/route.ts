import { z } from "zod";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";
import { invalidatePublicCache } from "@/lib/integrations/redis";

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
    const snap = await itemRef.get();

    if (!snap.exists) {
      throw new AppError("Listing not found.", 404, "ITEM_NOT_FOUND");
    }

    const now = new Date().toISOString();
    const nextStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";

    await itemRef.update({
      status: nextStatus,
      rejectionReason:
        decision === "REJECT" ? rejectionReason || "Rejected by moderator" : null,
      moderatedBy: admin.uid,
      moderatedAt: now,
      updatedAt: now,
    });

    await invalidatePublicCache("antlers3:public:items");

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
