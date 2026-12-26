import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { parseJsonBody } from "@/lib/api/validation";
import { isSafeRecipientEmail, sanitizeEmailSubject } from "@/lib/integrations/brevo";
import { isSafeCloudinaryPublicId } from "@/lib/integrations/cloudinary";
import { getOrSetPublicCache, invalidatePublicCache } from "@/lib/integrations/redis";
import { escapeHtml } from "@/lib/notifications/notify.server";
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

  it("SEC-008: prevents email CRLF header injection and escapes HTML/XSS in notification emails", () => {
    expect(sanitizeEmailSubject("Hello\r\nBcc: attacker@evil.com\nSubject: Fake")).toBe(
      "Hello Bcc: attacker@evil.com Subject: Fake"
    );
    expect(isSafeRecipientEmail("victim@example.com\r\nBcc: evil@example.com")).toBe(false);
    expect(isSafeRecipientEmail("valid.user@example.com")).toBe(true);
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
  });

  it("SEC-009: blocks Cloudinary publicId path traversal and out-of-namespace deletion attempts", () => {
    expect(isSafeCloudinaryPublicId("antlers3/mystery-box/abc_123")).toBe(true);
    expect(isSafeCloudinaryPublicId("antlers3/items/uid1/photo-1")).toBe(true);
    expect(isSafeCloudinaryPublicId("antlers3/../other-tenant/secret")).toBe(false);
    expect(isSafeCloudinaryPublicId("other-app/prod/banner")).toBe(false);
    expect(isSafeCloudinaryPublicId("")).toBe(false);
  });

  it("PERF-CACHE-001: getOrSetPublicCache coalesces concurrent misses (single-flight) and clears L1 on invalidatePublicCache", async () => {
    const key = `antlers3:test:singleflight:${Date.now()}`;
    let calls = 0;
    const loader = vi.fn(async () => {
      calls++;
      await new Promise((r) => setTimeout(r, 20));
      return { version: calls };
    });

    // 10 concurrent misses should invoke loader() exactly ONCE
    const results = await Promise.all(
      Array.from({ length: 10 }, () => getOrSetPublicCache(key, 60, loader))
    );
    expect(calls).toBe(1);
    expect(results.every((r) => r.version === 1)).toBe(true);

    // L1 hit serves immediately without re-running loader
    const warm = await getOrSetPublicCache(key, 60, loader);
    expect(warm.version).toBe(1);
    expect(calls).toBe(1);

    // Invalidation clears L1 immediately
    await invalidatePublicCache(key);
    const refreshed = await getOrSetPublicCache(key, 60, loader);
    expect(refreshed.version).toBe(2);
    expect(calls).toBe(2);
  });
});
