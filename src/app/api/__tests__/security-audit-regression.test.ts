import { describe, expect, it } from "vitest";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { parseJsonBody } from "@/lib/api/validation";
import nextConfig from "../../../../next.config";

describe("Security Audit Remediation Regression Tests", () => {
  it("SEC-001: parseJsonBody rejects oversized JSON payloads (>256 KB) with 413 PAYLOAD_TOO_LARGE", async () => {
    const schema = z.object({ data: z.string() });
    const bigPayload = JSON.stringify({ data: "A".repeat(300 * 1024) });
    const req = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: bigPayload,
    });

    await expect(parseJsonBody(req, schema)).rejects.toMatchObject({
      statusCode: 413,
      code: "PAYLOAD_TOO_LARGE",
    });

    const okReq = new Request("http://localhost:3000/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: "safe" }),
    });
    await expect(parseJsonBody(okReq, schema)).resolves.toEqual({ data: "safe" });
  });

  it("SEC-002: assertSameOrigin rejects cross-origin Origin, cross-origin Referer, and malformed Origin", () => {
    const badOrigin = new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://evil.example" },
    });
    expect(() => assertSameOrigin(badOrigin)).toThrow(/cross-origin/i);

    const badReferer = new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { host: "localhost:3000", referer: "https://evil.example/phish" },
    });
    expect(() => assertSameOrigin(badReferer)).toThrow(/cross-origin/i);

    const malformedOrigin = new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "not-a-valid-url" },
    });
    expect(() => assertSameOrigin(malformedOrigin)).toThrow(/invalid request origin/i);

    const validSameOrigin = new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });
    expect(() => assertSameOrigin(validSameOrigin)).not.toThrow();
  });

  it("SEC-004: next.config.ts disables X-Powered-By and browser source maps and enforces CSP + HSTS + no-store on private APIs", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    expect(nextConfig.productionBrowserSourceMaps).toBe(false);

    const headers = await nextConfig.headers?.();
    expect(headers).toBeDefined();
    const globalRule = headers?.find((h) => h.source === "/(.*)");
    const headerMap = new Map(globalRule?.headers.map((h) => [h.key, h.value]));

    expect(headerMap.get("X-Frame-Options")).toBe("DENY");
    expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headerMap.get("Strict-Transport-Security")).toContain("max-age=63072000");
    expect(headerMap.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(headerMap.get("Content-Security-Policy")).toContain("object-src 'none'");

    const apiCacheRule = headers?.find((h) => h.source.includes("mystery-box"));
    expect(apiCacheRule?.headers[0]?.value).toBe("no-store, private");
  });
});
