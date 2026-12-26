# Antlers 3.0 — Load Testing Plan (`load-test-plan.md`)

**Project:** Antlers 3.0 (`D:\antler\antlers3.0`)  
**Target Under Test:** Local production build (`next start -p 3099 -H 127.0.0.1`) — **NEVER production `https://antlers-co.vercel.app/`**.

## 1. Operation Classification & Bottleneck Map

| Operation / Area | Workload Profile | External Dependencies | Caching / Guardrails |
|---|---|---|---|
| Public pages (`/`, `/home`, `/games`, `/games/mystery-box`, `/swap-events`) | Read-heavy + SSR CPU | Upstash Redis (300s/120s TTL), Firestore (on cache miss) | `React.cache()` + Redis fail-open + bounded `limit(20..48)` |
| Auth session (`GET /api/auth/session`, `POST /api/auth/session`) | Auth/CPU + Firestore read | Firebase Admin Auth, Firestore `users/{uid}`, Upstash RL | `React.cache()` per-request dedup; `30/10m` IP rate limit |
| User & Admin Dashboards (`/dashboard`, `/admin`, `/admin/mystery-box`) | Read-heavy parallel aggregation | Firestore Admin SDK | 4–9 bounded parallel queries (`Promise.all`, `limit(20..100)`), 0 N+1 loops |
| Item/Borrow/Swap/Mystery Box Mutations | Write & Transaction-heavy | Firestore `runTransaction`, Cloudinary, Brevo, Upstash RL | Atomic transactions, `240` cap on Mystery Box allocation, idempotent `eventKey`s |
| Image Uploads (`/api/uploads/item-image`) | Network + Memory | Cloudinary signed stream upload | `5 MB` cap, magic-byte check, `20/5m` rate limit |
| Real-time Chat & Notifications | Persistent listener / WebSocket | Firebase Client SDK (Firestore listeners) | Scoped to active borrow/swap doc; listener cleanup on unmount |

## 2. Tooling & Execution Instructions
- **k6 scripts** (`tests/load/config.js`, `public-browsing.js`, `mixed-workload.js`): Ready for `k6 run -e BASE_URL=http://127.0.0.1:3099 -e PROFILE=normal tests/load/mixed-workload.js` whenever `k6` is installed.
- **Native Node.js Progressive Load Runner** (`tests/load/run-local-load.mjs`): Executed locally because `k6` binary is not installed on this Windows host. Strictly enforces `localhost`/`127.0.0.1` target and auto-aborts if error rate exceeds `10%`.
- **Blocked Profiles:** `Stress (100 VU)` and `Soak (30m)` are documented in `config.js` but **not** executed against production or paid external tiers to stay strictly within free-tier quotas.
