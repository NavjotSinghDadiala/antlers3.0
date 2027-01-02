import crypto from "node:crypto";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

/**
 * Centralized server-only Admin Authorization for Antlers 3.0.
 *
 * Security invariants:
 * - Strictly server-only (never import in Client Components).
 * - Core bootstrap admins are protected from demotion or suspension.
 * - Additional admins may be granted/revoked ONLY by an existing verified admin
 *   via the server-only `adminGrants` Firestore collection (`allow read, write: if false`).
 * - Never trust client-supplied emails, roles, localStorage, or query params.
 */
const ADMIN_ALLOWLIST_EMAILS = new Set<string>([
  "dadialanavjotsingh@gmail.com",
  "antlers.sharing@gmail.com",
]);

export const ADMIN_GRANTS_COLLECTION = "adminGrants";

export function adminGrantDocId(email: string): string {
  const normalized = email.trim().toLowerCase();
  const hash = crypto
    .createHash("sha256")
    .update(normalized)
    .digest("hex")
    .slice(0, 24);
  return `admin_grant_${hash}`;
}

export function isAllowlistedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_ALLOWLIST_EMAILS.has(email.trim().toLowerCase());
}

/**
 * Authoritative async server check: true if the verified Google email is either
 * a core bootstrap admin OR has an active server-only `adminGrants` record.
 */
export async function isAuthorizedAdminEmail(
  email?: string | null
): Promise<boolean> {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  if (ADMIN_ALLOWLIST_EMAILS.has(normalized)) return true;

  if (!isFirebaseAdminConfigured()) return false;
  try {
    const snap = await getAdminDb()
      .collection(ADMIN_GRANTS_COLLECTION)
      .doc(adminGrantDocId(normalized))
      .get();
    return snap.exists && snap.data()?.active !== false;
  } catch {
    return false;
  }
}

export function getAdminAllowlistCount(): number {
  return ADMIN_ALLOWLIST_EMAILS.size;
}
