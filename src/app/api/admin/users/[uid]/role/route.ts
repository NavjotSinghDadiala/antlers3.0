import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess, AppError } from "@/lib/api/response";
import { parseJsonBody } from "@/lib/api/validation";
import {
  ADMIN_GRANTS_COLLECTION,
  adminGrantDocId,
  isAllowlistedAdminEmail,
} from "@/lib/auth/admin-allowlist.server";
import { requireAdmin } from "@/lib/auth/rbac";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { createNotification } from "@/lib/notifications/notify.server";

const updateUserRoleSchema = z.object({
  role: z.enum(["ADMIN", "USER"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ uid: string }> }
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { uid } = await context.params;
    const { role } = await parseJsonBody(request, updateUserRoleSchema);

    if (uid === admin.uid) {
      throw new AppError(
        "You cannot modify your own administrator role.",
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

    const targetData = snap.data() ?? {};
    const targetEmail = String(targetData.email ?? "").trim().toLowerCase();
    if (!targetEmail) {
      throw new AppError(
        "Target user does not have a verified email address.",
        400,
        "MISSING_EMAIL"
      );
    }

    if (isAllowlistedAdminEmail(targetEmail)) {
      throw new AppError(
        "Core allowlisted administrator accounts are protected and cannot be modified.",
        403,
        "ADMIN_ACCOUNT_PROTECTED"
      );
    }

    const targetStatus = String(targetData.status ?? "ACTIVE").toUpperCase();
    if (role === "ADMIN" && targetStatus !== "ACTIVE") {
      throw new AppError(
        "Only active accounts can be granted administrator privileges.",
        400,
        "USER_NOT_ACTIVE"
      );
    }

    const now = new Date().toISOString();
    const grantRef = db
      .collection(ADMIN_GRANTS_COLLECTION)
      .doc(adminGrantDocId(targetEmail));

    if (role === "ADMIN") {
      await Promise.all([
        grantRef.set({
          emailLower: targetEmail,
          active: true,
          grantedByUid: admin.uid,
          grantedByEmail: admin.email,
          grantedAt: now,
          updatedAt: now,
        }),
        userRef.update({
          role: "ADMIN",
          roleUpdatedBy: admin.uid,
          updatedAt: now,
        }),
      ]);
    } else {
      await Promise.all([
        grantRef.delete(),
        userRef.update({
          role: "USER",
          roleUpdatedBy: admin.uid,
          updatedAt: now,
        }),
      ]);
    }

    await getAdminAuth()
      .setCustomUserClaims(uid, { role })
      .catch(() => undefined);

    const isGranted = role === "ADMIN";
    const title = isGranted
      ? "Administrator Access Granted"
      : "Administrator Access Removed";
    const body = isGranted
      ? "You have been granted Administrator privileges on Antlers. Switch to Admin Mode from your dashboard to manage moderation, members, and events."
      : "Your Antlers Administrator privileges have been revoked. Your regular member account remains active.";

    await createNotification({
      userId: uid,
      title,
      body,
      href: isGranted ? "/admin" : "/dashboard",
      eventKey: `admin_role:${uid}:${role}:${now.slice(0, 16)}`,
      emailTo: targetEmail,
      emailSubject: `Antlers — ${title}`,
      category: "Account Security",
      statusLabel: isGranted ? "Admin Granted" : "Member Role",
      statusTone: isGranted ? "success" : "info",
      ctaLabel: isGranted ? "Open Admin Console" : "Open Dashboard",
      details: [
        { label: "Account", value: targetEmail },
        { label: "New Role", value: role },
      ],
    });

    return apiSuccess(
      { uid, email: targetEmail, role, updatedAt: now },
      isGranted
        ? `Administrator access granted to ${targetEmail}.`
        : `Administrator access removed from ${targetEmail}.`
    );
  } catch (error) {
    return apiError(error);
  }
}
