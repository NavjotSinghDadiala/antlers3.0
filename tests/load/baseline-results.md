# Antlers 3.0 — Baseline Load Results (`baseline-results.md`)

**Target:** `http://127.0.0.1:3099` (local `next start` production build, single Node.js worker)  
**Profile:** Baseline — 1 Virtual User (`12.01s`)

| Metric | Measured Value |
|---|---:|
| Total Requests | 263 |
| Requests / sec (RPS) | 21.89 |
| Throughput | 846.3 KB/s |
| HTTP Status Distribution | `200`: 212 · `405`: 51 (`GET` on POST-only API routes) · `5xx`: **0** |
| Timeouts | 0 |
| **p50 Latency** | **37.1 ms** |
| **p90 Latency** | **61.2 ms** |
| **p95 Latency** | **77.0 ms** |
| **p99 Latency** | **193.6 ms** |
| **Max Latency** | **1712.0 ms** (cold Firestore + Redis cache warm-up on first `/swap-events` hit) |

## Slowest Routes (Baseline p95)
1. `GET /swap-events`: `565.2 ms` (includes cold initial Firestore read before 120s Redis cache populated)
2. `GET /games/mystery-box`: `193.6 ms`
3. `GET /games`: `144.6 ms`
4. `GET /home`: `82.4 ms`
5. `GET /what-we-offer`: `73.1 ms`
