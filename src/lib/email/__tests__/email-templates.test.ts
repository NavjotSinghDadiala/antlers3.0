import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  escapeEmailHtml,
  renderAntlersEmailHtml,
} from "@/lib/email/templates.server";

const mockSendTransactionalEmail = vi.fn<
  (params: { toEmail: string; subject: string; htmlContent: string }) => Promise<{
    ok: boolean;
    messageId: string;
  }>
>(async () => ({ ok: true, messageId: "msg_1" }));
const mockNotifGet = vi.fn();
const mockNotifSet = vi.fn(async () => undefined);
const mockUserGet = vi.fn();

vi.mock("@/lib/integrations/brevo", () => ({
  sendTransactionalEmail: mockSendTransactionalEmail,
}));

vi.mock("@/lib/firebase/admin", () => ({
  isFirebaseAdminConfigured: () => true,
  getAdminDb: () => ({
    collection: (name: string) => ({
      doc: () =>
        name === "notifications"
          ? { get: mockNotifGet, set: mockNotifSet }
          : { get: mockUserGet },
    }),
  }),
}));

describe("Branded Gmail-ready Antlers email templates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockNotifGet.mockResolvedValue({ exists: false });
    mockUserGet.mockResolvedValue({
      exists: true,
      data: () => ({
        email: "borrower@example.com",
        displayName: "Aarav",
      }),
    });
  });

  it("renders table-based Gmail-safe HTML with branding, badge, details, CTA and fallback link", () => {
    const html = renderAntlersEmailHtml({
      category: "Borrowing",
      title: "Borrow Request Accepted",
      body: "Your request to borrow the Canon AE-1 camera has been accepted.",
      statusLabel: "Accepted",
      statusTone: "success",
      recipientName: "Aarav",
      details: [
        { label: "Item", value: "Canon AE-1 Camera" },
        { label: "Status", value: "Accepted — Coordinate Handover" },
      ],
      ctaLabel: "Coordinate Handover",
      ctaHref: "/borrows/borrow_123",
    });

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain('role="presentation"');
    expect(html).toContain("ANTLERS");
    expect(html).toContain("Borrowing");
    expect(html).toContain("Accepted");
    expect(html).toContain("Hi Aarav,");
    expect(html).toContain("Canon AE-1 Camera");
    expect(html).toContain("Coordinate Handover &rarr;");
    expect(html).toContain("/borrows/borrow_123");
    expect(html).not.toContain("<script");
  });

  it("strictly escapes HTML/XSS payloads across all template fields", () => {
    const xss = `<script>alert("xss")</script>&'`;
    const html = renderAntlersEmailHtml({
      category: xss,
      title: xss,
      body: xss,
      statusLabel: xss,
      recipientName: xss,
      details: [{ label: xss, value: xss }],
      ctaLabel: xss,
      ctaHref: "/dashboard",
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain(escapeEmailHtml(xss));
  });

  it("createNotification auto-resolves recipient email and sends branded HTML via Brevo", async () => {
    const { createNotification } = await import("@/lib/notifications/notify.server");

    await createNotification({
      userId: "user_borrower",
      title: "Borrow Request Accepted",
      body: "Your borrow request was accepted by the lender.",
      href: "/borrows/borrow_99",
      eventKey: "borrow_accepted_borrow_99",
      details: [{ label: "Item", value: "Camping Tent" }],
    });

    expect(mockNotifSet).toHaveBeenCalledTimes(1);
    expect(mockSendTransactionalEmail).toHaveBeenCalledTimes(1);

    const call = mockSendTransactionalEmail.mock.calls[0][0] as {
      toEmail: string;
      subject: string;
      htmlContent: string;
    };
    expect(call.toEmail).toBe("borrower@example.com");
    expect(call.subject).toBe("Antlers — Borrow Request Accepted");
    expect(call.htmlContent).toContain("ANTLERS");
    expect(call.htmlContent).toContain("Hi Aarav,");
    expect(call.htmlContent).toContain("Camping Tent");
    expect(call.htmlContent).toContain("/borrows/borrow_99");
  });

  it("createNotification respects sendEmail: false without invoking Brevo", async () => {
    const { createNotification } = await import("@/lib/notifications/notify.server");

    await createNotification({
      userId: "user_borrower",
      title: "Silent Notice",
      body: "In-app only notification.",
      eventKey: "silent_notice_1",
      sendEmail: false,
    });

    expect(mockNotifSet).toHaveBeenCalledTimes(1);
    expect(mockSendTransactionalEmail).not.toHaveBeenCalled();
  });
});
