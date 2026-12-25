/**
 * Centralized server-only Admin Allowlist for Antlers 3.0.
 *
 * Security invariants:
 * - Strictly server-only (never import in Client Components).
 * - Only verified Google accounts matching one of these exact emails receive
 *   Admin privileges.
 * - Never trust client-supplied emails, roles, localStorage, or query params.
 */
const ADMIN_ALLOWLIST_EMAILS = new Set<string>([
  "dadialanavjotsingh@gmail.com",
  "antlers.sharing@gmail.com",
]);

export function isAllowlistedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_ALLOWLIST_EMAILS.has(email.trim().toLowerCase());
}

export function getAdminAllowlistCount(): number {
  return ADMIN_ALLOWLIST_EMAILS.size;
}
