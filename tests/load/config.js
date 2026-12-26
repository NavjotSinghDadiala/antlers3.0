// Reusable k6 configuration for Antlers 3.0 load testing.
// Usage: k6 run -e BASE_URL=http://127.0.0.1:3099 -e PROFILE=normal tests/load/mixed-workload.js
// NEVER point high-VU stress profiles at production.

export const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:3099";

export const PROFILES = {
  baseline: { vus: 1, duration: "2m" },
  light: { vus: 5, duration: "5m" },
  normal: { vus: 10, duration: "5m" },
  moderate: { vus: 25, duration: "5m" },
  heavy: { vus: 50, duration: "5m" },
  soak: { vus: 15, duration: "30m" },
};

export function getProfileOptions(profileName) {
  const key = (profileName || __ENV.PROFILE || "baseline").toLowerCase();
  const profile = PROFILES[key] || PROFILES.baseline;
  return {
    vus: profile.vus,
    duration: profile.duration,
    thresholds: {
      http_req_failed: [{ threshold: "rate<0.02", abortOnFail: true }],
      http_req_duration: [{ threshold: "p(95)<1500", abortOnFail: true }],
    },
  };
}
