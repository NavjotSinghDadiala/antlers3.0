import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiError } from "@/lib/api/response";
import { sendTransactionalEmail } from "@/lib/integrations/brevo";
import { escapeHtml } from "@/lib/notifications/notify.server";

describe("Stage 10 reliability, security, and observability regressions", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("HTML-escapes untrusted item titles and notification bodies before email rendering", () => {
    const escaped = escapeHtml(`<script>alert("xss")</script> & 'quoted'`);
    expect(escaped).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;quoted&#39;"
    );
  });

  it("fails open cleanly when Brevo network request throws a timeout error", async () => {
    process.env.BREVO_API_KEY = "test-key";
    process.env.BREVO_SENDER_EMAIL = "sender@antlers.click";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new DOMException("The operation was aborted due to timeout", "TimeoutError")
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const result = await sendTransactionalEmail({
      toEmail: "user@example.com",
      subject: "Test",
      htmlContent: "<p>Hello</p>",
    });

    expect(result).toEqual({ sent: false });
  });

  it("returns a correlation requestId on unhandled 500 errors without leaking internal messages", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const res = apiError(new Error("SENSITIVE_INTERNAL_DB_CONNECTION_STRING"));
    expect(res.status).toBe(500);
    const body = (await res.json()) as {
      success: boolean;
      code: string;
      message: string;
      requestId?: string;
    };

    expect(body.success).toBe(false);
    expect(body.code).toBe("INTERNAL_SERVER_ERROR");
    expect(body.message).toBe("An unexpected error occurred.");
    expect(body.message).not.toContain("SENSITIVE_INTERNAL");
    expect(body.requestId).toBeTruthy();
    expect(res.headers.get("X-Request-Id")).toBe(body.requestId);
  });
});
