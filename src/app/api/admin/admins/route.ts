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

const adminEmailSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(180),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { email } = await parseJsonBody(request, adminEmailSchema);
    const normalized = email.trim().toLowerCase();

    if (isAllowlistedAdminEmail(normalized)) {
      return apiSuccess(
        { email: normalized, role: "ADMIN" },
        `${normalized} is already a core administrator.`
      );
    }

    const db = getAdminDb();
    const now = new Date().toISOString();
    const grantRef = db
      .collection(ADMIN_GRANTS_COLLECTION)
      .doc(adminGrantDocId(normalized));

    await grantRef.set({
      emailLower: normalized,
      active: true,
      grantedByUid: admin.uid,
      grantedByEmail: admin.email,
      grantedAt: now,
      updatedAt: now,
    });

    // If this email already has a registered user profile, sync role & custom claims immediately
    const userSnap = await db
      .collection("users")
      .where("email", "==", normalized)
      .limit(1)
      .get();

    if (!userSnap.empty) {
      const userDoc = userSnap.docs[0];
      await userDoc.ref.update({
        role: "ADMIN",
        roleUpdatedBy: admin.uid,
        updatedAt: now,
      });
      await getAdminAuth()
        .setCustomUserClaims(userDoc.id, { role: "ADMIN" })
        .catch(() => undefined);
    }

    return apiSuccess(
      { email: normalized, role: "ADMIN", updatedAt: now },
      `Administrator access granted to ${normalized}.`
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { email } = await parseJsonBody(request, adminEmailSchema);
    const normalized = email.trim().toLowerCase();

    if (normalized === admin.email.trim().toLowerCase()) {
      throw new AppError(
        "You cannot revoke your own administrator access.",
        400,
        "SELF_MODIFICATION_BLOCKED"
      );
    }

    if (isAllowlistedAdminEmail(normalized)) {
      throw new AppError(
        "Core allowlisted administrators cannot be removed.",
        403,
        "ADMIN_ACCOUNT_PROTECTED"
      );
    }

    const db = getAdminDb();
    const now = new Date().toISOString();
    await db
      .collection(ADMIN_GRANTS_COLLECTION)
      .doc(adminGrantDocId(normalized))
      .delete();

    const userSnap = await db
      .collection("users")
      .where("email", "==", normalized)
      .limit(1)
      .get();

    if (!userSnap.empty) {
      const userDoc = userSnap.docs[0];
      await userDoc.ref.update({
        role: "USER",
        roleUpdatedBy: admin.uid,
        updatedAt: now,
      });
      await getAdminAuth()
        .setCustomUserClaims(userDoc.id, { role: "USER" })
        .catch(() => undefined);
    }

    return apiSuccess(
      { email: normalized, role: "USER", updatedAt: now },
      `Administrator access removed from ${normalized}.`
    );
  } catch (error) {
    return apiError(error);
  }
}
