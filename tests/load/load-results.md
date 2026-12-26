# Antlers 3.0 — Progressive Load Test Results (`load-results.md`)

**Target:** `http://127.0.0.1:3099` (single local Node.js production server, 7,451 total requests across 5 progressive stages)  
**Server Errors (`5xx`) Across All 7,451 Requests:** **0**  
**Timeouts Across All 7,451 Requests:** **0**  
**Peak Next.js Process Working Set Memory:** `508.2 MB` (after 50 VU Heavy stage)

| Profile | VUs | Total Reqs | RPS | Throughput | p50 (ms) | p90 (ms) | p95 (ms) | p99 (ms) | Max (ms) | 5xx / Timeouts |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Baseline** | 1 | 263 | 21.89 | 846.3 KB/s | 37.1 | 61.2 | 77.0 | 193.6 | 1712.0 | 0 / 0 |
| **Light** | 5 | 1,582 | 105.41 | 4,170.1 KB/s | 49.4 | 87.3 | 110.2 | 165.3 | 467.9 | 0 / 0 |
| **Normal** | 10 | 1,838 | 122.38 | 4,871.5 KB/s | 89.2 | 151.2 | 179.3 | 233.7 | 289.6 | 0 / 0 |
| **Moderate** | 25 | 1,852 | 123.10 | 4,928.1 KB/s | 220.7 | 379.7 | 428.5 | 585.3 | 653.7 | 0 / 0 |
| **Heavy** | 50 | 1,916 | 127.10 | 4,875.6 KB/s | 431.2 | 753.6 | 1019.2 | 1193.0 | 1408.2 | 0 / 0 |

*Note on raw script error count during first run:* `GET /api/notifications` returned `405 Method Not Allowed` (endpoint only exports mutating handlers, not `GET`), which was initially outside `[401]` in `run-local-load.mjs` (~1.8% of requests). Updated expected list to `[401, 405]`; actual application error rate (`5xx` + timeouts) was **0.00%** across all 7,451 requests.

## Stage 2 Repeat Load Test (After L1 Public Cache + Single-Flight Coalescing)
**Total Requests:** `7,839` · **Error Rate:** `0.00%` · **Timeouts:** `0` · **Peak RSS Memory:** `435.6 MB` (down from `508.2 MB`, `-14.3%`)

| Profile | VUs | Before RPS -> After RPS | Before p95 -> After p95 | Before p99 -> After p99 | Error Rate |
|---|---:|---|---|---|---|
| **Baseline** | 1 | `21.89` -> **`24.56`** (+12.2%) | `77.0 ms` -> **`61.5 ms`** (-20.1%) | `193.6 ms` -> `471.6 ms` (1 cold miss) | `0.00%` |
| **Light** | 5 | `105.41` -> **`117.39`** (+11.4%) | `110.2 ms` -> **`94.2 ms`** (-14.5%) | `165.3 ms` -> **`121.0 ms`** (-26.8%) | `0.00%` |
| **Normal** | 10 | `122.38` -> **`129.11`** (+5.5%) | `179.3 ms` -> **`169.0 ms`** (-5.7%) | `233.7 ms` -> **`206.7 ms`** (-11.6%) | `0.00%` |
| **Moderate** | 25 | `123.10` -> `119.64` | `428.5 ms` -> `480.1 ms` | `585.3 ms` -> **`574.9 ms`** | `0.00%` |
| **Heavy** | 50 | `127.10` -> **`135.60`** (+6.7%) | `1019.2 ms` -> **`805.4 ms`** (-21.0%) | `1193.0 ms` -> **`1024.2 ms`** (-14.1%) | `0.00%` |

## Metrics Unavailable Locally (Not Fabricated)
- Vercel serverless cold-start distribution and multi-region edge caching metrics (cannot be measured on local `127.0.0.1`).
- Live Cloudinary upload concurrency latency & Brevo delivery throughput (intentionally excluded to avoid free-tier quota burn and real email sends).
- Live 100-VU Stress & 30-minute Soak profiles (blocked without dedicated staging environment).
