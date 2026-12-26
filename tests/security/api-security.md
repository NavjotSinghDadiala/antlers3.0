# API Security Audit (`api-security.md`)

## Controls Verified Across All API Route Handlers
1. **CSRF Protection (`src/lib/api/origin.ts`):** All mutating routes (`POST`, `PATCH`, `DELETE`) call `assertSameOrigin(request)`, validating `Origin` (and `Referer` fallback when `Origin` is absent) against `Host`. Verified in `security-audit-regression.test.ts` and `mystery-box-comprehensive-qa.test.ts`.
2. **Oversized Payload DoS Protection — FIXED (SEC-001):**
   - `src/lib/api/validation.ts` (`parseJsonBody`) previously called `await request.json()` with no byte limit.
   - **Remediated:** Now enforces a strict **256 KB** limit (`Content-Length` + actual UTF-8 byte length) returning `413 PAYLOAD_TOO_LARGE` before parsing. Verified in `security-audit-regression.test.ts`.
3. **Rate Limiting — HARDENED (SEC-002, SEC-003):**
   - Upstash Redis fixed-window fail-open limiter (`src/lib/api/rate-limit.ts`) active on `/api/uploads/item-image` (20/5m), `/api/items`, `/api/borrows`, `/api/swaps`, `/api/mystery-box/.../join` (15/10m), `/contribute` (15/10m), and newly added to `/api/auth/session` (30/10m per IP), `/mystery-box/.../withdraw` (15/10m), and `/mystery-box/.../confirm-receipt` (15/10m).
4. **Input Validation & Mass-Assignment Protection:**
   - All request bodies validated via Zod schemas; extra/forged properties (e.g., `status: "APPROVED"`, `contributorUid`, `isAdmin: true`) are stripped.
   - Malformed JSON returns `400 INVALID_JSON` with zero stack traces or internal DB details leaked (`apiError`).
5. **Private API Caching:**
   - `next.config.ts` sets `Cache-Control: no-store, private` on `/api/(auth|admin|borrows|swaps|notifications|uploads|items|mystery-box)/:path*`.
