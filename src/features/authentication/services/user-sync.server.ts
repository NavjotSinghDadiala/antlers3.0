import type { DecodedIdToken } from "firebase-admin/auth";
import { isAuthorizedAdminEmail } from "@/lib/auth/admin-allowlist.server";
import { getAdminDb } from "@/lib/firebase/admin";
import { AppError } from "@/lib/api/response";
import { logger } from "@/lib/logger";
import type { UserRole, UserStatus } from "@/types/domain";
import type { AuthenticatedUser } from "@/features/authentication/types/auth.types";

function normalizeRole(raw: unknown): UserRole {
  const upper = String(raw ?? "USER").toUpperCase();
  if (upper === "ADMIN" || upper === "MODERATOR") {
    return upper;
  }
  return "USER";
}

function normalizeStatus(raw: unknown): UserStatus {
  const upper = String(raw ?? "ACTIVE").toUpperCase();
  if (upper === "BANNED" || upper === "SUSPENDED") {
    return upper;
  }
  return "ACTIVE";
}

/**
 * Automatically creates or updates the user's Firestore profile upon verified
 * Google Sign-In. Never stores passwords. Preserves server-assigned roles and
 * links to an approved `legacyUsers` staging record if one matches the verified
 * Google email (without overwriting any already-linked account).
 */
export async function syncAuthenticatedUserProfile(
  decoded: DecodedIdToken
): Promise<AuthenticatedUser> {
  const email = (decoded.email ?? "").trim().toLowerCase();
  if (!email || !decoded.email_verified) {
    throw new AppError(
      "A verified Google email address is required to access Antlers.",
      403,
      "VERIFIED_GOOGLE_EMAIL_REQUIRED"
    );
  }

  const db = getAdminDb();
  const userRef = db.collection("users").doc(decoded.uid);
  const now = new Date().toISOString();
  const isGrantedAdmin = await isAuthorizedAdminEmail(email);
  const displayName =
    (typeof decoded.name === "string" && decoded.name.trim()) ||
    email.split("@")[0] ||
    "Antlers Member";
  const photoURL =
    typeof decoded.picture === "string" && decoded.picture.trim()
      ? decoded.picture
      : null;

  return db.runTransaction(async (tx) => {
    const existingSnap = await tx.get(userRef);

    // Helper: safely find and claim an unlinked historical record matching verified email
    async function tryLinkLegacyAccount(): Promise<{
      legacyUserId?: string;
      legacyContact?: string;
      legacyUsername?: string;
    }> {
      const legacyQuery = await tx.get(
        db
          .collection("legacyUsers")
          .where("emailLower", "==", email)
          .where("migrationStatus", "==", "PENDING_GOOGLE_LINK")
          .limit(2)
      );

      if (legacyQuery.empty) {
        return {};
      }

      if (legacyQuery.size > 1) {
        logger.warn("Duplicate pending legacyUsers records found for email; skipping auto-link", {
          uid: decoded.uid,
        });
        return {};
      }

      const legacyDoc = legacyQuery.docs[0];
      const legacyData = legacyDoc.data();

      // Guard against conflicting existing link
      if (legacyData.linkedUid && legacyData.linkedUid !== decoded.uid) {
        logger.warn("Legacy user record already linked to a different UID", {
          uid: decoded.uid,
          legacyId: legacyDoc.id,
        });
        return {};
      }

      const candidateLegacyId = String(legacyData.legacyUserId ?? legacyDoc.id);
      const conflictCheck = await tx.get(
        db
          .collection("users")
          .where("legacyUserId", "==", candidateLegacyId)
          .limit(1)
      );
      if (!conflictCheck.empty && conflictCheck.docs[0].id !== decoded.uid) {
        logger.warn("Conflicting Antlers 3.0 account already claims legacyUserId", {
          uid: decoded.uid,
          legacyUserId: candidateLegacyId,
        });
        return {};
      }

      tx.update(legacyDoc.ref, {
        migrationStatus: "LINKED",
        linkedUid: decoded.uid,
        linkedAt: now,
      });

      logger.info("Linked verified Google user to historical Antlers 2.0 record (Option A)", {
        uid: decoded.uid,
        legacyUserId: candidateLegacyId,
      });

      return {
        legacyUserId: candidateLegacyId,
        legacyContact:
          typeof legacyData.contactNumber === "string" && legacyData.contactNumber.trim()
            ? legacyData.contactNumber.trim()
            : undefined,
        legacyUsername:
          typeof legacyData.username === "string" && legacyData.username.trim()
            ? legacyData.username.trim()
            : undefined,
      };
    }

    if (existingSnap.exists) {
      const existing = existingSnap.data() ?? {};
      const status = normalizeStatus(existing.status);
      if (status === "BANNED") {
        throw new AppError(
          "This account has been suspended. Please contact Antlers support.",
          403,
          "ACCOUNT_BANNED"
        );
      }

      // Support late-linking if returning user signed in before legacy staging import
      let resolvedLegacyId = existing.legacyUserId
        ? String(existing.legacyUserId)
        : undefined;
      let lateLegacyContact: string | undefined;

      if (!resolvedLegacyId) {
        const linked = await tryLinkLegacyAccount();
        resolvedLegacyId = linked.legacyUserId;
        lateLegacyContact = linked.legacyContact;
      }

      // Role is strictly server-controlled via core allowlist + server-only adminGrants
      const role: UserRole = isGrantedAdmin
        ? "ADMIN"
        : normalizeRole(decoded.role ?? existing.role) === "MODERATOR"
          ? "MODERATOR"
          : "USER";
      tx.set(
        userRef,
        {
          email,
          role,
          displayName: existing.displayName || displayName,
          photoURL: photoURL ?? existing.photoURL ?? null,
          ...(resolvedLegacyId && !existing.legacyUserId
            ? { legacyUserId: resolvedLegacyId }
            : {}),
          ...(lateLegacyContact && !existing.contactNumber
            ? { contactNumber: lateLegacyContact }
            : {}),
          emailVerified: true,
          authProvider: "google.com",
          lastLoginAt: now,
          updatedAt: now,
        },
        { merge: true }
      );

      return {
        uid: decoded.uid,
        email,
        displayName: String(existing.displayName || displayName),
        photoURL: (photoURL ?? existing.photoURL ?? null) as string | null,
        emailVerified: true,
        role,
        status,
        legacyUserId: resolvedLegacyId,
      };
    }

    // New user: link historical account if verified Google email matches
    const linked = await tryLinkLegacyAccount();

    // Role is strictly controlled by the server-side admin allowlist & adminGrants
    const initialRole: UserRole = isGrantedAdmin ? "ADMIN" : "USER";
    const initialDisplayName = displayName || linked.legacyUsername || "Antlers Member";

    tx.set(userRef, {
      uid: decoded.uid,
      email,
      displayName: initialDisplayName,
      username: initialDisplayName,
      photoURL,
      ...(linked.legacyContact ? { contactNumber: linked.legacyContact } : {}),
      ...(linked.legacyUserId ? { legacyUserId: linked.legacyUserId } : {}),
      role: initialRole,
      status: "ACTIVE" as UserStatus,
      emailVerified: true,
      authProvider: "google.com",
      createdAt: now,
      lastLoginAt: now,
      updatedAt: now,
    });

    return {
      uid: decoded.uid,
      email,
      displayName: initialDisplayName,
      photoURL,
      emailVerified: true,
      role: initialRole,
      status: "ACTIVE",
      legacyUserId: linked.legacyUserId,
    };
  });
}
