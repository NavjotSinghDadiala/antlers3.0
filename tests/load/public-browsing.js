import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, getProfileOptions } from "./config.js";

export const options = getProfileOptions();

const PUBLIC_ROUTES = [
  "/",
  "/home",
  "/games",
  "/games/mystery-box",
  "/swap-events",
  "/what-we-offer",
  "/how-it-works",
  "/community",
  "/api/health",
];

export default function () {
  const route = PUBLIC_ROUTES[Math.floor(Math.random() * PUBLIC_ROUTES.length)];
  const res = http.get(`${BASE_URL}${route}`);
  check(res, {
    "status is 200": (r) => r.status === 200,
    "latency < 1500ms": (r) => r.timings.duration < 1500,
  });
  sleep(0.3);
}
