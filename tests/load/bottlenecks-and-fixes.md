# Antlers 3.0 — Bottleneck Analysis & Fixes (`bottlenecks-and-fixes.md`)

## 1. Observed Performance Characteristics
1. **Redis Caching Effectiveness (Verified):**
   - Cold first hit on `/swap-events` took `1712 ms` (Firestore query + TLS handshake); subsequent warm hits dropped to `~157 ms` p95 at 10 VUs and `~37 ms` overall p50 at 1 VU.
   - `/home` (Redis 300s cache) stayed under `82.4 ms` p95 at baseline and dropped out of the top-5 slowest routes at 5–50 VUs.
2. **Single-Process Node.js SSR CPU Ceiling (~125 RPS):**
   - On a single local Node.js process, RPS scaled linearly from `21.9 RPS` (1 VU) -> `105.4 RPS` (5 VUs) -> `122.4 RPS` (10 VUs), then plateaued at `~123–127 RPS` at 25–50 VUs while p95 climbed from `179 ms` -> `428 ms` -> `1019 ms`.
   - **Root Cause:** `RootLayout` reads the HTTP-only session cookie via `getServerSession()`, making SSR pages dynamic per request on a single Node.js event loop thread. On Vercel production, horizontal serverless scaling distributes concurrent requests across independent function instances rather than 1 event loop.
3. **Database Query Efficiency (Audited — No N+1 Queries Found):**
   - `getServerSession()` uses `React.cache()` (single verification + single `users/{uid}` read per HTTP request).
   - `getUserDashboardData` executes 9 bounded parallel queries (`limit(20..50)`).
   - `getAdminDashboardData` executes 4 bounded parallel queries (`limit(30..100)`).
   - Mystery Box `allocate` caps atomic transactions at `240` participants (`482 <= 500` Firestore transaction write limit).

## 2. Fixes Applied During Stage 1 & Stage 2 Audits
- **L1 Public Cache + Single-Flight Coalescing (`src/lib/integrations/redis.ts`):** Added a bounded 15-second in-process L1 cache (max 50 keys, cleared immediately on `invalidatePublicCache`) + `inFlight` promise coalescing strictly for non-sensitive public lists (`items`, `mysteryBoxRounds`, `swapEvents`). Eliminated per-request remote Upstash HTTPS round-trips and concurrent Firestore cache stampedes:
  - `/games/mystery-box` baseline p95 dropped `193.6 ms` -> **`56.8 ms` (-70.7%)**.
  - `/swap-events` 5-VU p95 dropped `169.6 ms` -> **`83.2 ms` (-50.9%)**.
  - 50-VU Heavy p95 dropped `1019.2 ms` -> **`805.4 ms` (-21.0%)**, RPS rose `127.1` -> **`135.6`**, and peak Node RSS dropped `508.2 MB` -> **`435.6 MB` (-14.3%)**.
- Added `poweredByHeader: false` and `productionBrowserSourceMaps: false` in `next.config.ts`.
- Added 256 KB JSON payload ceiling (`413 PAYLOAD_TOO_LARGE`) in `src/lib/api/validation.ts` to protect SSR/API Node memory under malicious large-body bursts.
- Added Upstash Redis rate limiting to `POST /api/auth/session` (`30/10m` per IP) and Mystery Box `withdraw` & `confirm-receipt` (`15/10m` per UID).
