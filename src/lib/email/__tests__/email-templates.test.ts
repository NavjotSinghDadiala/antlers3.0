import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  claimAndProcessEmailJob,
  drainPendingEmailOutbox,
  EMAIL_OUTBOX_COLLECTION,
  EMAIL_OUTBOX_LEASE_MS,
  EMAIL_OUTBOX_MAX_ATTEMPTS,
  enqueueEmailJob,
} from "@/lib/email/outbox.server";
import {
  escapeEmailHtml,
  renderAntlersEmailHtml,
} from "@/lib/email/templates.server";

const mockSendTransactionalEmail = vi.fn<
  (params: { toEmail: string; subject: string; htmlContent: string }) => Promise<{
    sent: boolean;
  }>
>(async () => ({ sent: true }));

type DocData = Record<string, unknown>;
const store = new Map<string, DocData>();
const versions = new Map<string, number>();
let failNextTransactionCommit = false;

function getVer(key: string): number {
  return versions.get(key) ?? 0;
}
function bumpVer(key: string): void {
  versions.set(key, getVer(key) + 1);
}

const mockDb = {
  collection: (col: string) => ({
    doc: (id: string) => {
      const key = `${col}/${id}`;
      return {
        __key: key,
        id,
        create: async (data: DocData) => {
          if (store.has(key)) {
            throw Object.assign(new Error("6 ALREADY_EXISTS: Document already exists"), {
              code: 6,
            });
          }
          store.set(key, { ...data });
        },
        get: async () => {
          const val = store.get(key);
          return { exists: Boolean(val), id, data: () => (val ? { ...val } : undefined) };
        },
        set: async (data: DocData) => {
          store.set(key, { ...data });
        },
        update: async (data: DocData) => {
          const prev = store.get(key) ?? {};
          store.set(key, { ...prev, ...data });
        },
      };
    },
    where: (field: string, op: string, value: unknown) => {
      const prefix = `${col}/`;
      const query = {
        limit: () => query,
        get: async () => {
          const docs: Array<{ id: string; data: () => DocData }> = [];
          for (const [k, v] of store.entries()) {
            if (!k.startsWith(prefix)) continue;
            if (op === "==" && v[field] === value) {
              docs.push({ id: k.slice(prefix.length), data: () => ({ ...v }) });
            }
          }
          return { docs, empty: docs.length === 0, size: docs.length };
        },
      };
      return query;
    },
  }),
  runTransaction: async <T>(
    fn: (tx: {
      get: (ref: { __key: string; id: string }) => Promise<{
        exists: boolean;
        id: string;
        data: () => DocData | undefined;
      }>;
      set: (ref: { __key: string }, data: DocData) => void;
      update: (ref: { __key: string }, data: DocData) => void;
    }) => Promise<T>
  ): Promise<T> => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const readVersions = new Map<string, number>();
      const staged: Array<{ op: "set" | "update"; key: string; data: DocData }> = [];
      const tx = {
        get: async (ref: { __key: string; id: string }) => {
          if (!readVersions.has(ref.__key)) {
            readVersions.set(ref.__key, getVer(ref.__key));
          }
          const val = store.get(ref.__key);
          return { exists: Boolean(val), id: ref.id, data: () => (val ? { ...val } : undefined) };
        },
        set: (ref: { __key: string }, data: DocData) => {
          staged.push({ op: "set", key: ref.__key, data: { ...data } });
        },
        update: (ref: { __key: string }, data: DocData) => {
          staged.push({ op: "update", key: ref.__key, data: { ...data } });
        },
      };
      const result = await fn(tx);
      if (failNextTransactionCommit) {
        failNextTransactionCommit = false;
        throw new Error("Simulated Firestore transaction commit failure");
      }
      // Firestore OCC: retry if any read doc changed before commit
      let conflict = false;
      for (const [k, ver] of readVersions.entries()) {
        if (getVer(k) !== ver) {
          conflict = true;
          break;
        }
      }
      if (conflict) continue;

      for (const w of staged) {
        if (w.op === "set") {
          store.set(w.key, { ...w.data });
        } else {
          const prev = store.get(w.key) ?? {};
          store.set(w.key, { ...prev, ...w.data });
        }
        bumpVer(w.key);
      }
      return result;
    }
    throw new Error("ABORTED: Transaction exceeded max OCC retries");
  },
};

vi.mock("@/lib/integrations/brevo", () => ({
  sendTransactionalEmail: (params: {
    toEmail: string;
    subject: string;
    htmlContent: string;
  }) => mockSendTransactionalEmail(params),
}));

vi.mock("@/lib/firebase/admin", () => ({
  isFirebaseAdminConfigured: () => true,
  getAdminDb: () => mockDb,
}));

describe("Branded Gmail-ready Antlers email templates & durable emailOutbox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.clear();
    versions.clear();
    failNextTransactionCommit = false;
    mockSendTransactionalEmail.mockResolvedValue({ sent: true });
    store.set("users/user_borrower", {
      email: "borrower@example.com",
      displayName: "Aarav",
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

  it("normalizes localhost, 127.0.0.1, and preview URLs to production, preserves valid production URLs, and rejects untrusted external URLs", () => {
    const prevAppUrl = process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    try {
      const htmlRelative = renderAntlersEmailHtml({
        category: "Borrowing",
        title: "New Borrow Request",
        body: "Someone requested your camera.",
        ctaHref: "/borrows/b_101",
      });
      expect(htmlRelative).toContain("https://antlers-co.vercel.app/borrows/b_101");
      expect(htmlRelative).not.toMatch(/localhost|127\.0\.0\.1|0\.0\.0\.0/i);

      const htmlAbsoluteLocal = renderAntlersEmailHtml({
        category: "Listing Moderation",
        title: "Listing Approved",
        body: "Your listing is live.",
        ctaHref: "http://localhost:3000/items/item_55",
      });
      expect(htmlAbsoluteLocal).toContain("https://antlers-co.vercel.app/items/item_55");

      const htmlLoopback = renderAntlersEmailHtml({
        category: "Borrowing",
        title: "Loopback Rewrite",
        body: "Loopback test.",
        ctaHref: "http://127.0.0.1:3000/borrows/b_55",
      });
      expect(htmlLoopback).toContain("https://antlers-co.vercel.app/borrows/b_55");

      const htmlPreview = renderAntlersEmailHtml({
        category: "Item Swaps",
        title: "Preview Rewrite",
        body: "Preview URL test.",
        ctaHref: "https://antlers-git-feat-ui-navjot.vercel.app/swaps/sw_88",
      });
      expect(htmlPreview).toContain("https://antlers-co.vercel.app/swaps/sw_88");
      expect(htmlPreview).not.toContain("antlers-git-feat-ui-navjot.vercel.app");

      const htmlValidProd = renderAntlersEmailHtml({
        category: "Borrowing",
        title: "Valid Production URL",
        body: "Production URL test.",
        ctaHref: "https://antlers-co.vercel.app/items/item_99",
      });
      expect(htmlValidProd).toContain("https://antlers-co.vercel.app/items/item_99");

      // Untrusted external URLs must be REJECTED (fallback to /dashboard), NOT allowed or path-rewritten
      for (const badUrl of [
        "https://evil.example.com/phishing-login",
        "http://attacker.org/items/stolen",
        "//evil.example.com/redirect",
        "javascript:alert(1)",
      ]) {
        const htmlBad = renderAntlersEmailHtml({
          category: "Security",
          title: "Untrusted URL Test",
          body: "Must reject untrusted link.",
          ctaHref: badUrl,
        });
        expect(htmlBad).toContain('href="https://antlers-co.vercel.app/dashboard"');
        expect(htmlBad).not.toContain("evil.example.com");
        expect(htmlBad).not.toContain("attacker.org");
        expect(htmlBad).not.toContain("phishing-login");
        expect(htmlBad).not.toContain("/items/stolen");
        expect(htmlBad).not.toContain("javascript:");
      }
    } finally {
      if (prevAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
      else process.env.NEXT_PUBLIC_APP_URL = prevAppUrl;
    }
  });

  it("renders clickable trusted HTTPS item image, rejects untrusted/localhost images, and renders cleanly without images across all categories", () => {
    const html = renderAntlersEmailHtml({
      category: "Borrowing",
      title: "Borrow Request Received",
      body: "A neighbor wants to borrow your vintage camera.",
      ctaHref: "/borrows/b_202",
      itemHref: "/items/item_202",
      itemImageUrl: "https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/cam.jpg",
      itemImageAlt: "Vintage 35mm Film Camera",
    });

    expect(html).toContain("https://res.cloudinary.com/dozs9nea8/image/upload/v1/antlers3/items/cam.jpg");
    expect(html).toContain('alt="Vintage 35mm Film Camera"');
    expect(html).toContain('href="https://antlers-co.vercel.app/items/item_202"');
    expect(html).not.toContain("localhost");

    // Localhost and untrusted external image URLs are rejected cleanly without breaking email HTML
    for (const badImg of [
      "http://localhost:3000/assets/test.png",
      "http://127.0.0.1:3000/assets/test.png",
      "https://evil.example.com/pixel.png",
      "http://res.cloudinary.com/dozs9nea8/image/upload/insecure.jpg",
    ]) {
      const htmlBadImg = renderAntlersEmailHtml({
        category: "Borrowing",
        title: "Untrusted Image Rejection",
        body: "Fallback test.",
        ctaHref: "/borrows/b_202",
        itemImageUrl: badImg,
      });
      expect(htmlBadImg).not.toContain(badImg);
      expect(htmlBadImg).toContain("<!DOCTYPE html>");
    }

    // All 6 status tones render cleanly when no item image is supplied
    const tones = ["success", "warning", "danger", "info", "mystery", "event"] as const;
    for (const tone of tones) {
      const htmlNoImg = renderAntlersEmailHtml({
        category: `Category ${tone}`,
        title: `Notice ${tone}`,
        body: "Image-less notification renders cleanly.",
        statusLabel: tone.toUpperCase(),
        statusTone: tone,
        ctaHref: "/dashboard",
      });
      expect(htmlNoImg).toContain("<!DOCTYPE html>");
      expect(htmlNoImg).toContain("https://antlers-co.vercel.app/dashboard");
      // Only the Antlers brand header logo <img> is present (no item thumbnail <img>)
      expect(htmlNoImg.match(/<img /g)?.length).toBe(1);
    }
  });

  it("createNotification creates notification + emailOutbox job, resolves recipient, sends via Brevo, and marks SENT", async () => {
    const { createNotification } = await import("@/lib/notifications/notify.server");

    await createNotification({
      userId: "user_borrower",
      title: "Borrow Request Accepted",
      body: "Your borrow request was accepted by the lender.",
      href: "/borrows/borrow_99",
      eventKey: "borrow_accepted_borrow_99",
      details: [{ label: "Item", value: "Camping Tent" }],
    });

    expect(mockSendTransactionalEmail).toHaveBeenCalledTimes(1);
    const call = mockSendTransactionalEmail.mock.calls[0][0];
    expect(call.toEmail).toBe("borrower@example.com");
    expect(call.subject).toBe("Antlers — Borrow Request Accepted");
    expect(call.htmlContent).toContain("ANTLERS");
    expect(call.htmlContent).toContain("Hi Aarav,");
    expect(call.htmlContent).toContain("Camping Tent");

    const outboxEntries = Array.from(store.entries()).filter(([k]) =>
      k.startsWith(`${EMAIL_OUTBOX_COLLECTION}/`)
    );
    expect(outboxEntries).toHaveLength(1);
    expect(outboxEntries[0][1].status).toBe("SENT");
  });

  it("createNotification respects sendEmail: false without enqueueing or invoking Brevo", async () => {
    const { createNotification } = await import("@/lib/notifications/notify.server");

    await createNotification({
      userId: "user_borrower",
      title: "Silent Notice",
      body: "In-app only notification.",
      eventKey: "silent_notice_1",
      sendEmail: false,
    });

    const notifEntries = Array.from(store.keys()).filter((k) =>
      k.startsWith("notifications/")
    );
    const outboxEntries = Array.from(store.keys()).filter((k) =>
      k.startsWith(`${EMAIL_OUTBOX_COLLECTION}/`)
    );
    expect(notifEntries).toHaveLength(1);
    expect(outboxEntries).toHaveLength(0);
    expect(mockSendTransactionalEmail).not.toHaveBeenCalled();
  });

  it("deduplicates concurrent createNotification calls with the same eventKey", async () => {
    const { createNotification } = await import("@/lib/notifications/notify.server");

    await Promise.all([
      createNotification({
        userId: "user_borrower",
        title: "Listing Submitted for Moderation",
        body: "First delivery should succeed.",
        eventKey: "item_submitted:item_123",
      }),
      createNotification({
        userId: "user_borrower",
        title: "Listing Submitted for Moderation",
        body: "Concurrent duplicate should be suppressed.",
        eventKey: "item_submitted:item_123",
      }),
    ]);

    expect(mockSendTransactionalEmail).toHaveBeenCalledTimes(1);
  });

  it("persists PENDING job with backoff on transient Brevo failure and delivers on subsequent drain", async () => {
    mockSendTransactionalEmail
      .mockResolvedValueOnce({ sent: false })
      .mockResolvedValueOnce({ sent: true });

    const { docId, enqueued } = await enqueueEmailJob({
      userId: "user_borrower",
      eventKey: "transient_fail_1",
      subject: "Antlers — Retry Test",
      template: {
        category: "Borrowing",
        title: "Retry Test",
        body: "Should recover after Brevo outage.",
      },
    });
    expect(enqueued).toBe(true);

    const t0 = Date.UTC(2027, 0, 1, 12, 0, 0);
    const first = await claimAndProcessEmailJob(docId, {
      ignoreBackoff: true,
      nowMs: t0,
    });
    expect(first.status).toBe("RETRY_SCHEDULED");
    expect(store.get(`${EMAIL_OUTBOX_COLLECTION}/${docId}`)?.status).toBe("PENDING");
    expect(store.get(`${EMAIL_OUTBOX_COLLECTION}/${docId}`)?.attempts).toBe(1);

    // Before backoff expires -> drain skips it
    const earlyDrain = await drainPendingEmailOutbox(10, t0 + 5_000);
    expect(earlyDrain.scanned).toBe(0);
    expect(earlyDrain.sent).toBe(0);

    // After 30s backoff expires -> drain retries and succeeds
    const recoveredDrain = await drainPendingEmailOutbox(10, t0 + 35_000);
    expect(recoveredDrain.sent).toBe(1);
    expect(store.get(`${EMAIL_OUTBOX_COLLECTION}/${docId}`)?.status).toBe("SENT");
  });

  it("prevents concurrent workers from claiming an active lease, and reclaims expired leases", async () => {
    const { docId } = await enqueueEmailJob({
      userId: "user_borrower",
      eventKey: "lease_test_1",
      subject: "Antlers — Lease Test",
      template: {
        category: "Borrowing",
        title: "Lease Test",
        body: "Lease exclusion test.",
      },
    });

    const t0 = Date.UTC(2027, 0, 1, 12, 0, 0);
    // Simulate Worker A holding an active PROCESSING lease
    store.set(`${EMAIL_OUTBOX_COLLECTION}/${docId}`, {
      ...store.get(`${EMAIL_OUTBOX_COLLECTION}/${docId}`)!,
      status: "PROCESSING",
      leaseOwner: "worker-a",
      leaseUntil: new Date(t0 + EMAIL_OUTBOX_LEASE_MS).toISOString(),
      attempts: 1,
    });

    // Worker B tries while lease is still valid -> SKIPPED
    const blocked = await claimAndProcessEmailJob(docId, { nowMs: t0 + 10_000 });
    expect(blocked).toEqual({ status: "SKIPPED", reason: "lease_active" });
    expect(mockSendTransactionalEmail).not.toHaveBeenCalled();

    // After lease expires (Worker A crashed) -> Worker B reclaims and delivers
    const reclaimed = await claimAndProcessEmailJob(docId, {
      nowMs: t0 + EMAIL_OUTBOX_LEASE_MS + 1_000,
    });
    expect(reclaimed).toEqual({ status: "SENT" });
    expect(mockSendTransactionalEmail).toHaveBeenCalledTimes(1);
  });

  it("marks job FAILED after exhausting EMAIL_OUTBOX_MAX_ATTEMPTS", async () => {
    mockSendTransactionalEmail.mockResolvedValue({ sent: false });

    const { docId } = await enqueueEmailJob({
      userId: "user_borrower",
      eventKey: "exhaust_test_1",
      subject: "Antlers — Exhaust Test",
      template: {
        category: "Borrowing",
        title: "Exhaust Test",
        body: "Permanent outage test.",
      },
    });

    let lastStatus = "";
    for (let i = 0; i < EMAIL_OUTBOX_MAX_ATTEMPTS; i++) {
      const res = await claimAndProcessEmailJob(docId, {
        ignoreBackoff: true,
        nowMs: Date.UTC(2027, 0, 1, 12, i * 10, 0),
      });
      lastStatus = res.status;
    }

    expect(lastStatus).toBe("FAILED");
    expect(store.get(`${EMAIL_OUTBOX_COLLECTION}/${docId}`)?.status).toBe("FAILED");
  });

  it("drainPendingEmailOutbox automatically discovers and recovers expired PROCESSING leases without manual job ID", async () => {
    const { docId } = await enqueueEmailJob({
      userId: "user_borrower",
      eventKey: "drain_expired_lease_1",
      subject: "Antlers — Expired Lease Drain Test",
      template: {
        category: "Borrowing",
        title: "Expired Lease Test",
        body: "Should be automatically discovered by drainPendingEmailOutbox.",
      },
    });

    const t0 = Date.UTC(2027, 0, 1, 14, 0, 0);
    // Worker A crashed mid-flight leaving job stuck in PROCESSING with an expiring lease
    store.set(`${EMAIL_OUTBOX_COLLECTION}/${docId}`, {
      ...store.get(`${EMAIL_OUTBOX_COLLECTION}/${docId}`)!,
      status: "PROCESSING",
      leaseOwner: "crashed-worker",
      leaseUntil: new Date(t0 + EMAIL_OUTBOX_LEASE_MS).toISOString(),
      attempts: 1,
    });

    // While lease is still active -> drain ignores it
    const whileActive = await drainPendingEmailOutbox(10, t0 + 15_000);
    expect(whileActive.scanned).toBe(0);
    expect(whileActive.sent).toBe(0);
    expect(mockSendTransactionalEmail).not.toHaveBeenCalled();

    // Once lease expires -> drain automatically discovers, reclaims, sends, and marks SENT
    const afterExpiry = await drainPendingEmailOutbox(
      10,
      t0 + EMAIL_OUTBOX_LEASE_MS + 1_000
    );
    expect(afterExpiry.scanned).toBe(1);
    expect(afterExpiry.sent).toBe(1);
    expect(mockSendTransactionalEmail).toHaveBeenCalledTimes(1);
    expect(store.get(`${EMAIL_OUTBOX_COLLECTION}/${docId}`)?.status).toBe("SENT");
  });

  it("atomic notification + emailOutbox co-commit prevents orphaned notification on tx failure and handles Brevo timeout cleanly", async () => {
    const { createNotification } = await import("@/lib/notifications/notify.server");

    // 1. Failure-injection: Firestore tx commit fails -> NEITHER notification NOR emailOutbox is created
    failNextTransactionCommit = true;
    await createNotification({
      userId: "user_borrower",
      title: "Borrow Request Accepted",
      body: "Atomic commit failure test.",
      eventKey: "atomic_fail_1",
    });

    const notifsAfterFail = Array.from(store.keys()).filter((k) =>
      k.startsWith("notifications/")
    );
    const outboxAfterFail = Array.from(store.keys()).filter((k) =>
      k.startsWith(`${EMAIL_OUTBOX_COLLECTION}/`)
    );
    expect(notifsAfterFail).toHaveLength(0);
    expect(outboxAfterFail).toHaveLength(0);
    expect(mockSendTransactionalEmail).not.toHaveBeenCalled();

    // 2. Retry succeeds atomically, then Brevo times out -> job returns to PENDING (not stuck in PROCESSING)
    mockSendTransactionalEmail
      .mockRejectedValueOnce(new Error("AbortError: The operation timed out"))
      .mockResolvedValueOnce({ sent: true });

    await createNotification({
      userId: "user_borrower",
      title: "Borrow Request Accepted",
      body: "Atomic commit retry test.",
      eventKey: "atomic_fail_1",
    });

    const notifEntries = Array.from(store.entries()).filter(([k]) =>
      k.startsWith("notifications/")
    );
    const outboxEntries = Array.from(store.entries()).filter(([k]) =>
      k.startsWith(`${EMAIL_OUTBOX_COLLECTION}/`)
    );
    expect(notifEntries).toHaveLength(1);
    expect(outboxEntries).toHaveLength(1);
    expect(outboxEntries[0][1].status).toBe("PENDING");
    expect(outboxEntries[0][1].leaseOwner).toBeNull();

    // 3. Duplicate createNotification retry creates zero duplicates
    await createNotification({
      userId: "user_borrower",
      title: "Borrow Request Accepted",
      body: "Atomic commit retry test.",
      eventKey: "atomic_fail_1",
    });
    expect(
      Array.from(store.keys()).filter((k) => k.startsWith("notifications/"))
    ).toHaveLength(1);
    expect(
      Array.from(store.keys()).filter((k) =>
        k.startsWith(`${EMAIL_OUTBOX_COLLECTION}/`)
      )
    ).toHaveLength(1);

    // 4. Scheduled drain after backoff recovers the timed-out email and marks it SENT
    const drainResult = await drainPendingEmailOutbox(10, Date.now() + 60_000);
    expect(drainResult.sent).toBe(1);
    expect(store.get(outboxEntries[0][0])?.status).toBe("SENT");
  });
});
