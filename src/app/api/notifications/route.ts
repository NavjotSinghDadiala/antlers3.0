import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { requireAuth } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";

const patchNotificationSchema = z.object({
  id: z.string().min(4).optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await requireAuth({ requireVerifiedEmail: true });
    const input = await parseJsonBody(request, patchNotificationSchema);

    const db = getAdminDb();

    if (input.markAll) {
      const snap = await db
        .collection("notifications")
        .where("userId", "==", session.uid)
        .where("isRead", "==", false)
        .limit(100)
        .get();

      const batch = db.batch();
      for (const doc of snap.docs) {
        batch.update(doc.ref, { isRead: true });
      }
      await batch.commit();
      return apiSuccess({ updated: snap.size }, "All notifications marked as read.");
    }

    if (!input.id) {
      throw new AppError("Notification id or markAll is required.", 400, "INVALID_REQUEST");
    }

    const ref = db.collection("notifications").doc(input.id);
    const snap = await ref.get();
    if (!snap.exists) {
      throw new AppError("Notification not found.", 404, "NOT_FOUND");
    }
    if (snap.data()?.userId !== session.uid) {
      throw new AppError("Cannot modify another user's notification.", 403, "FORBIDDEN");
    }

    await ref.update({ isRead: true });
    return apiSuccess({ id: input.id, isRead: true }, "Notification marked as read.");
  } catch (error) {
    return apiError(error);
  }
}
