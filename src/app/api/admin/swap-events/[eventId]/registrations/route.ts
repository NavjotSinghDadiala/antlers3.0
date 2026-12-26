import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/firebase/admin";

export async function GET(
  _request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  try {
    await requireAdmin();
    const { eventId } = await context.params;

    const db = getAdminDb();
    const eventRef = db.collection("swapEvents").doc(eventId);
    const eventSnap = await eventRef.get();
    if (!eventSnap.exists) {
      throw new AppError("Swap event not found.", 404, "EVENT_NOT_FOUND");
    }

    const regSnap = await eventRef
      .collection("registrations")
      .limit(100)
      .get();

    const participants = regSnap.docs.map((doc) => {
      const d = doc.data();
      return {
        uid: doc.id,
        displayName: String(d.displayName ?? "Member"),
        email: String(d.email ?? ""),
        status: String(d.status ?? "REGISTERED"),
        registeredAt: String(d.registeredAt ?? ""),
      };
    });

    return apiSuccess({ eventId, participants });
  } catch (error) {
    return apiError(error);
  }
}
