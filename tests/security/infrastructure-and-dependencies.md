# Infrastructure, Headers & Dependency Security Audit (`infrastructure-and-dependencies.md`)

## 1. HTTP Security Headers (`next.config.ts`)
- `Content-Security-Policy`: Restricts `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`, with scoped allowlists for Firebase Auth, Google Sign-In, and Cloudinary.
- `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
- `X-Frame-Options`: `DENY`
- `X-Content-Type-Options`: `nosniff`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Cross-Origin-Opener-Policy`: `same-origin-allow-popups` (preserves Google Sign-In popup)
- `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`
- **Hardening Applied (SEC-004):** Added `poweredByHeader: false` (removes `X-Powered-By: Next.js`) and `productionBrowserSourceMaps: false` (prevents client source-map exposure).

## 2. Secret Hygiene & Client Bundle Scan
- `.env` and `.env.local` and `service-account*.json` are listed in `.gitignore` and verified untracked in Git.
- Static scan across `.next/static/chunks/*.js` for `FIREBASE_ADMIN_PRIVATE_KEY`, `CLOUDINARY_API_SECRET`, `BREVO_API_KEY`, `UPSTASH_REDIS_REST_TOKEN`, `BEGIN PRIVATE KEY`: **0 matches (`ZERO_SECRETS_IN_CLIENT_BUNDLE`)**.
- `/api/health` returns only boolean availability flags (`firebaseAdmin`, `cloudinary`, `upstashRedis`, `brevo`) with zero credentials or host details.

## 3. Dependency Vulnerability Audit (`npm audit --omit=dev`)
| Package | Severity | Path | Status / Risk Assessment |
|---|---|---|---|
| `zod <4.6.6` | High | Direct dependency (`zod@3.x`) | Upstream fix requires breaking major `zod@4.x`; mitigated by our new 256 KB JSON payload ceiling (`SEC-001`) and bounded Zod schemas (`.max()` on all arrays/strings). |
| `uuid <11.1.1` | Moderate (8 transitive paths) | `firebase-admin` -> `@google-cloud/firestore` / `@google-cloud/storage` | Upstream fix requires breaking major `firebase-admin@14.7.0`. Affects `v3/v5/v6` with caller-supplied `buf` only — not exercised by Antlers code. |
