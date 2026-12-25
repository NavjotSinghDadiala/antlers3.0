import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";

const updateEventSchema = z.object({
  status: z.enum([
    "PENDING",
    "REGISTRATION_OPEN",
    "REGISTRATION_CLOSED",
    "ACTIVE",
    "COMPLETED",
    "CANCELLED",
  ]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { eventId } = await context.params;
    const { status } = await parseJsonBody(request, updateEventSchema);

    const db = getAdminDb();
    const ref = db.collection("swapEvents").doc(eventId);
    const snap = await ref.get();
    if (!snap.exists) {
      throw new AppError("Swap event not found.", 404, "EVENT_NOT_FOUND");
    }

    const now = new Date().toISOString();
    await ref.update({
      status,
      updatedBy: admin.uid,
      updatedAt: now,
    });

    return apiSuccess({ eventId, status }, `Swap event status updated to ${status}.`);
  } catch (error) {
    return apiError(error);
  }
}
