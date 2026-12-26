/**
 * 3x repeated load-variability benchmark for Antlers 3.0 (localhost only).
 * Captures run-to-run variability and route-specific p50/p95/p99 latency distributions
 * across Baseline (1 VU), Normal (10 VUs), Moderate (25 VUs), and Heavy (50 VUs).
 */

const BASE_URL = process.env.LOAD_BASE_URL || "http://127.0.0.1:3099";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE_URL)) {
  console.error("REFUSED: localhost only.");
  process.exit(1);
}

const ROUTES = [
  { weight: 15, path: "/home" },
  { weight: 12, path: "/api/auth/session" },
  { weight: 10, path: "/" },
  { weight: 10, path: "/games/mystery-box" },
  { weight: 10, path: "/games" },
  { weight: 10, path: "/swap-events" },
  { weight: 10, path: "/what-we-offer" },
  { weight: 10, path: "/how-it-works" },
  { weight: 8, path: "/community" },
  { weight: 5, path: "/api/health" },
];
const TOTAL_W = ROUTES.reduce((s, r) => s + r.weight, 0);

function pick() {
  let x = Math.random() * TOTAL_W;
  for (const r of ROUTES) {
    x -= r.weight;
    if (x <= 0) return r.path;
  }
  return ROUTES[0].path;
}

function pct(sorted, p) {
  if (!sorted.length) return 0;
  return Number(
    sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)].toFixed(1)
  );
}

async function runStage(vus, durationMs) {
  const endAt = Date.now() + durationMs;
  const all = [];
  const byRoute = {};
  let ok = 0;
  let err = 0;

  const worker = async () => {
    while (Date.now() < endAt) {
      const path = pick();
      const t0 = performance.now();
      try {
        const res = await fetch(`${BASE_URL}${path}`, { redirect: "manual" });
        await res.arrayBuffer();
        const ms = performance.now() - t0;
        all.push(ms);
        (byRoute[path] ||= []).push(ms);
        if (res.status === 200) ok++;
        else err++;
      } catch {
        err++;
      }
    }
  };

  const s0 = performance.now();
  await Promise.all(Array.from({ length: vus }, () => worker()));
  const sec = (performance.now() - s0) / 1000;
  all.sort((a, b) => a - b);

  const routes = {};
  for (const [k, arr] of Object.entries(byRoute)) {
    arr.sort((a, b) => a - b);
    routes[k] = { n: arr.length, p50: pct(arr, 50), p95: pct(arr, 95), p99: pct(arr, 99), max: pct(arr, 100) };
  }

  return {
    vus,
    total: ok + err,
    err,
    rps: Number(((ok + err) / sec).toFixed(2)),
    p50: pct(all, 50),
    p95: pct(all, 95),
    p99: pct(all, 99),
    max: pct(all, 100),
    routes,
  };
}

for (let run = 1; run <= 3; run++) {
  const r1 = await runStage(1, 6000);
  const r10 = await runStage(10, 6000);
  const r25 = await runStage(25, 6000);
  const r50 = await runStage(50, 6000);
  console.log(JSON.stringify({ run, stages: [r1, r10, r25, r50] }));
}
