# Authentication & Authorization Security Audit (`authentication-and-authorization.md`)

## 1. Authentication & Session Controls Verified (`src/lib/auth/session.ts`, `src/app/api/auth/session/route.ts`)
- **Provider Restriction:** Strictly enforces `decoded.firebase?.sign_in_provider === "google.com"` (blocks email/password or anonymous tokens).
- **Email Verification:** Enforces `decoded.email_verified === true` on session minting and protected API routes.
- **Recent Auth Window:** Requires `auth_time` within 5 minutes before minting a 5-day Firebase session cookie.
- **Cookie Flags:** `httpOnly: true`, `secure: process.env.NODE_ENV === "production"`, `sameSite: "lax"`, `path: "/"`.
- **Revocation on Sign-Out:** `DELETE /api/auth/session` calls `getAdminAuth().revokeRefreshTokens(session.uid)` and clears the cookie (`maxAge: 0`).
- **Banned Account Blocking:** `getServerSession()` checks `users/{uid}.status === "BANNED"` and rejects with `null`.
- **Hardening Applied (SEC-002):** Replaced duplicated local `assertSameOrigin` in `session/route.ts` with shared `@/lib/api/origin` (adds `Referer` fallback) and added IP-based Upstash rate limiting (`30/10m`) on `POST /api/auth/session`.

## 2. Authorization, RBAC & IDOR Verification
- **Strict Server Allowlist:** Only `dadialanavjotsingh@gmail.com` and `antlers.sharing@gmail.com` (verified emails) receive `isAdmin: true`. Client headers (`x-admin`, `x-user-role`) are ignored (`403` verified in `mystery-box-comprehensive-qa.test.ts` & `rbac.test.ts`).
- **IDOR Defenses Verified:**
  - Non-owners cannot modify/delete items (`security-authorization.test.ts`).
  - Unrelated users cannot read or message borrow/swap conversations (`security-authorization.test.ts`).
  - Unrelated users cannot read or confirm another recipient's Mystery Box reveal (`403` verified).
  - Protected routes (`/dashboard`, `/admin`, `/admin/mystery-box`, `/games/mystery-box/*/my-box`, `/contribute`, `/reveal`) redirect unauthenticated visitors to `/signin` (verified in Playwright Chrome E2E).
