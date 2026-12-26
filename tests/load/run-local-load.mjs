/**
 * Native Node.js progressive HTTP load runner for Antlers 3.0 local production server.
 * Executes realistic weighted workload mixes across progressive concurrency profiles
 * and reports RPS, status codes, p50/p90/p95/p99/max latency, throughput, and error rate.
 *
 * SAFETY: Strictly restricted to localhost / 127.0.0.1 to prevent accidental production load.
 * Usage: node tests/load/run-local-load.mjs
 */

const BASE_URL = process.env.LOAD_BASE_URL || "http://127.0.0.1:3099";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE_URL)) {
  console.error("REFUSED: run-local-load.mjs only targets localhost/127.0.0.1.");
  process.exit(1);
}

const WORKLOAD = [
  // 40% public browsing & discovery
  { weight: 10, name: "GET /", path: "/", expected: [200] },
  { weight: 15, name: "GET /home", path: "/home", expected: [200] },
  { weight: 8, name: "GET /what-we-offer", path: "/what-we-offer", expected: [200] },
  { weight: 7, name: "GET /how-it-works", path: "/how-it-works", expected: [200] },
  // 20% auth & session verification
  { weight: 12, name: "GET /api/auth/session", path: "/api/auth/session", expected: [200] },
  { weight: 8, name: "GET /signin", path: "/signin", expected: [200] },
  // 15% items & protected API auth boundaries (zero mutations/emails)
  { weight: 8, name: "GET /api/items (unauth)", path: "/api/items", expected: [200, 401, 405] },
  { weight: 7, name: "GET /api/borrows (unauth)", path: "/api/borrows", expected: [401, 405] },
  // 10% Mystery Box
  { weight: 5, name: "GET /games", path: "/games", expected: [200] },
  { weight: 5, name: "GET /games/mystery-box", path: "/games/mystery-box", expected: [200] },
  // 10% Swaps & Community
  { weight: 5, name: "GET /swap-events", path: "/swap-events", expected: [200] },
  { weight: 5, name: "GET /community", path: "/community", expected: [200] },
  // 5% Health & Notifications boundary
  { weight: 3, name: "GET /api/health", path: "/api/health", expected: [200] },
  { weight: 2, name: "GET /api/notifications (unauth)", path: "/api/notifications", expected: [401, 405] },
];

const TOTAL_WEIGHT = WORKLOAD.reduce((s, w) => s + w.weight, 0);

function pickTask() {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const item of WORKLOAD) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return WORKLOAD[0];
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

async function runProfile({ name, vus, durationMs }) {
  const endAt = Date.now() + durationMs;
  const latencies = [];
  const statusCounts = {};
  const perRoute = {};
  let totalBytes = 0;
  let success = 0;
  let failed = 0;
  let timeouts = 0;
  let aborted = false;

  const worker = async () => {
    while (Date.now() < endAt && !aborted) {
      const task = pickTask();
      const start = performance.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(`${BASE_URL}${task.path}`, {
          redirect: "manual",
          signal: controller.signal,
        });
        const buf = await res.arrayBuffer();
        const ms = performance.now() - start;
        latencies.push(ms);
        totalBytes += buf.byteLength;
        statusCounts[res.status] = (statusCounts[res.status] || 0) + 1;

        if (!perRoute[task.name]) perRoute[task.name] = [];
        perRoute[task.name].push(ms);

        if (task.expected.includes(res.status)) {
          success++;
        } else {
          failed++;
        }
      } catch (err) {
        const ms = performance.now() - start;
        latencies.push(ms);
        failed++;
        if (err && err.name === "AbortError") timeouts++;
        statusCounts.ERR = (statusCounts.ERR || 0) + 1;
      } finally {
        clearTimeout(timer);
      }

      const total = success + failed;
      if (total >= 30 && failed / total > 0.1) {
        aborted = true;
      }
    }
  };

  const t0 = performance.now();
  await Promise.all(Array.from({ length: vus }, () => worker()));
  const elapsedSec = (performance.now() - t0) / 1000;

  latencies.sort((a, b) => a - b);
  const total = success + failed;
  const rps = total / elapsedSec;
  const throughputKBps = totalBytes / 1024 / elapsedSec;
  const errorRate = total > 0 ? (failed / total) * 100 : 0;

  const routeP95 = Object.entries(perRoute)
    .map(([route, arr]) => {
      arr.sort((a, b) => a - b);
      return { route, count: arr.length, p95: Number(percentile(arr, 95).toFixed(1)) };
    })
    .sort((a, b) => b.p95 - a.p95);

  return {
    name,
    vus,
    durationSec: Number(elapsedSec.toFixed(2)),
    total,
    success,
    failed,
    timeouts,
    aborted,
    rps: Number(rps.toFixed(2)),
    throughputKBps: Number(throughputKBps.toFixed(1)),
    errorRatePct: Number(errorRate.toFixed(2)),
    p50Ms: Number(percentile(latencies, 50).toFixed(1)),
    p90Ms: Number(percentile(latencies, 90).toFixed(1)),
    p95Ms: Number(percentile(latencies, 95).toFixed(1)),
    p99Ms: Number(percentile(latencies, 99).toFixed(1)),
    maxMs: Number((latencies[latencies.length - 1] || 0).toFixed(1)),
    statusCounts,
    slowestRoutes: routeP95.slice(0, 5),
  };
}

const PROFILES = [
  { name: "Baseline (1 VU)", vus: 1, durationMs: 12000 },
  { name: "Light (5 VUs)", vus: 5, durationMs: 15000 },
  { name: "Normal (10 VUs)", vus: 10, durationMs: 15000 },
  { name: "Moderate (25 VUs)", vus: 25, durationMs: 15000 },
  { name: "Heavy (50 VUs)", vus: 50, durationMs: 15000 },
];

const results = [];
for (const p of PROFILES) {
  const res = await runProfile(p);
  results.push(res);
  console.log(JSON.stringify(res));
  if (res.aborted || res.errorRatePct > 5) {
    console.error(`Stopping progressive ramp after ${p.name} due to error rate ${res.errorRatePct}%`);
    break;
  }
}
