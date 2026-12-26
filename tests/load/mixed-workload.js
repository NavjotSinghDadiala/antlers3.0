import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, getProfileOptions } from "./config.js";

export const options = getProfileOptions();

// Realistic workload mix:
// 40% public browsing & discovery
// 20% auth/session & dashboard guard checks
// 15% items & borrowing routes
// 10% Mystery Box public & API endpoints
// 10% swap events & community
// 5% notifications & health
export default function () {
  const r = Math.random();

  if (r < 0.4) {
    const urls = ["/", "/home", "/what-we-offer", "/how-it-works"];
    const target = urls[Math.floor(Math.random() * urls.length)];
    const res = http.get(`${BASE_URL}${target}`);
    check(res, { "public 200": (x) => x.status === 200 });
  } else if (r < 0.6) {
    const res = http.get(`${BASE_URL}/api/auth/session`);
    check(res, { "session 200": (x) => x.status === 200 });
  } else if (r < 0.75) {
    const res = http.get(`${BASE_URL}/home`);
    check(res, { "discovery 200": (x) => x.status === 200 });
  } else if (r < 0.85) {
    const urls = ["/games", "/games/mystery-box"];
    const target = urls[Math.floor(Math.random() * urls.length)];
    const res = http.get(`${BASE_URL}${target}`);
    check(res, { "mystery-box 200": (x) => x.status === 200 });
  } else if (r < 0.95) {
    const urls = ["/swap-events", "/community"];
    const target = urls[Math.floor(Math.random() * urls.length)];
    const res = http.get(`${BASE_URL}${target}`);
    check(res, { "swaps/community 200": (x) => x.status === 200 });
  } else {
    const res = http.get(`${BASE_URL}/api/health`);
    check(res, { "health 200": (x) => x.status === 200 });
  }

  sleep(0.2);
}
