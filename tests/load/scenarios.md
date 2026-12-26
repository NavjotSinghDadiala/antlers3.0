# Antlers 3.0 — Load Scenarios & Workload Distribution (`scenarios.md`)

## Weighted Mixed Workload (`tests/load/run-local-load.mjs` & `mixed-workload.js`)

| Traffic Share | Category | Endpoints Exercised | Expected Status |
|---:|---|---|---|
| **40%** | Public browsing & discovery | `GET /`, `GET /home`, `GET /what-we-offer`, `GET /how-it-works` | `200` |
| **20%** | Auth & session verification | `GET /api/auth/session`, `GET /signin` | `200` |
| **15%** | Items & borrowing auth boundaries | `GET /api/items`, `GET /api/borrows` (unauthenticated guard check — zero mutations/emails) | `200`, `401`, `405` |
| **10%** | Mystery Box | `GET /games`, `GET /games/mystery-box` | `200` |
| **10%** | Swaps & Community | `GET /swap-events`, `GET /community` | `200` |
| **5%** | Health & Notifications boundary | `GET /api/health`, `GET /api/notifications` | `200`, `401`/`405` |

## Progressive Load Profiles Executed Locally
1. **Baseline:** 1 VU (12s local window; 2m in k6 `config.js`)
2. **Light:** 5 VUs (15s local window; 5m in k6 `config.js`)
3. **Normal:** 10 VUs (15s local window; 5m in k6 `config.js`)
4. **Moderate:** 25 VUs (15s local window; 5m in k6 `config.js`)
5. **Heavy:** 50 VUs (15s local window; 5m in k6 `config.js`)

## Concurrency & Contention Scenarios (Executed via Automated Transactional Test Harness)
- Dual-admin simultaneous Mystery Box allocation (`Promise.all([allocate(), allocate()])`) -> `[200, 409]`
- Parallel last-slot capacity contention (`maxParticipants: 2`, 1 slot left) -> `[201, 409]`
- Parallel duplicate contribution submission -> `[201, 409]`
- Parallel meetup `COLLECT_ITEM`, `DISTRIBUTE_ITEM`, and `confirm-receipt` -> `[200, 409]` / `[200, 400]`
