import { z } from "zod";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import { isAllowlistedAdminEmail } from "@/lib/auth/admin-allowlist.server";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";

const updateUserStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED", "BANNED"]),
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
  context: { params: Promise<{ uid: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { uid } = await context.params;
    const { status } = await parseJsonBody(request, updateUserStatusSchema);

    if (uid === admin.uid) {
      throw new AppError(
        "You cannot change your own administrator account status.",
        400,
        "SELF_MODIFICATION_BLOCKED"
      );
    }

    const db = getAdminDb();
    const userRef = db.collection("users").doc(uid);
    const snap = await userRef.get();

    if (!snap.exists) {
      throw new AppError("User record not found.", 404, "USER_NOT_FOUND");
    }

    const targetEmail = String(snap.data()?.email ?? "");
    if (isAllowlistedAdminEmail(targetEmail)) {
      throw new AppError(
        "Allowlisted administrator accounts cannot be suspended or banned.",
        403,
        "ADMIN_ACCOUNT_PROTECTED"
      );
    }

    const now = new Date().toISOString();
    await userRef.update({
      status,
      updatedAt: now,
      statusUpdatedBy: admin.uid,
    });

    if (status === "BANNED" || status === "SUSPENDED") {
      await getAdminAuth().revokeRefreshTokens(uid).catch(() => undefined);
    }

    return apiSuccess(
      { uid, status, updatedAt: now },
      `User account status updated to ${status}.`
    );
  } catch (error) {
    return apiError(error);
  }
}
