import { createHash } from "crypto";
import {
  escapeEmailHtml,
  renderAntlersEmailHtml,
  type EmailDetailRow,
  type EmailStatusTone,
} from "@/lib/email/templates.server";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { sendTransactionalEmail } from "@/lib/integrations/brevo";
import { logger } from "@/lib/logger";

export function escapeHtml(input: string): string {
  return escapeEmailHtml(input);
}

export interface CreateNotificationParams {
  userId: string;
  title: string;
  body: string;
  href?: string;
  /** Deterministic key preventing duplicate notifications on retried requests */
  eventKey: string;
  /** Optional explicit email recipient; if omitted, resolved safely from users/{userId} */
  emailTo?: string;
  /** Optional explicit email subject; defaults to `Antlers — ${title}` */
  emailSubject?: string;
  /** Send branded transactional email via Brevo (defaults to true, fail-open) */
  sendEmail?: boolean;
  /** Optional structured metadata for branded Gmail HTML templates */
  category?: string;
  statusLabel?: string;
  statusTone?: EmailStatusTone;
  details?: EmailDetailRow[];
  ctaLabel?: string;
}

function inferEmailMeta(params: CreateNotificationParams): {
  category: string;
  statusLabel: string;
  statusTone: EmailStatusTone;
  ctaLabel: string;
} {
  const key = params.eventKey.toLowerCase();
  const title = params.title.toLowerCase();

  let category = "Community Update";
  let ctaLabel = "Open in Antlers";

  if (key.includes("mystery") || key.includes("mb_")) {
    category = "Mystery Box";
    ctaLabel = "Open Mystery Box";
  } else if (key.includes("swap_event") || key.includes("event")) {
    category = "Swap Events";
    ctaLabel = "View Swap Event";
  } else if (key.includes("swap")) {
    category = "Item Swaps";
    ctaLabel = "View Swap Thread";
  } else if (key.includes("borrow")) {
    category = "Borrowing";
    ctaLabel = "View Borrow Request";
  } else if (key.includes("item") || key.includes("moderate")) {
    category = "Listing Moderation";
    ctaLabel = "View Listing";
  }

  let statusTone: EmailStatusTone = "info";
  let statusLabel = "Update";

  if (
    title.includes("approved") ||
    title.includes("accepted") ||
    title.includes("completed") ||
    title.includes("returned") ||
    title.includes("confirmed") ||
    title.includes("registered")
  ) {
    statusTone = "success";
    statusLabel = title.includes("returned")
      ? "Returned"
      : title.includes("completed")
        ? "Completed"
        : title.includes("accepted")
          ? "Accepted"
          : title.includes("registered")
            ? "Registered"
            : "Approved";
  } else if (
    title.includes("rejected") ||
    title.includes("declined") ||
    title.includes("cancelled") ||
    title.includes("suspended")
  ) {
    statusTone = "danger";
    statusLabel = title.includes("cancelled")
      ? "Cancelled"
      : title.includes("suspended")
        ? "Account Notice"
        : "Declined";
  } else if (key.includes("mystery") || key.includes("mb_")) {
    statusTone = "mystery";
    statusLabel = "Mystery Box";
  } else if (key.includes("swap_event")) {
    statusTone = "event";
    statusLabel = "Swap Event";
  } else if (title.includes("request") || title.includes("proposal")) {
    statusTone = "warning";
    statusLabel = "Action Needed";
  }

  return {
    category: params.category ?? category,
    statusLabel: params.statusLabel ?? statusLabel,
    statusTone: params.statusTone ?? statusTone,
    ctaLabel: params.ctaLabel ?? ctaLabel,
  };
}

export async function createNotification(
  params: CreateNotificationParams
): Promise<void> {
  if (!isFirebaseAdminConfigured()) return;

  try {
    const db = getAdminDb();
    const docId = createHash("sha256")
      .update(`${params.userId}:${params.eventKey}`)
      .digest("hex")
      .slice(0, 32);

    const ref = db.collection("notifications").doc(docId);
    const existing = await ref.get();
    if (existing.exists) {
      return; // Idempotent: already recorded for this event
    }

    const now = new Date().toISOString();
    await ref.set({
      userId: params.userId,
      title: params.title,
      body: params.body,
      href: params.href ?? "/dashboard",
      eventKey: params.eventKey,
      isRead: false,
      createdAt: now,
    });

    const shouldSendEmail = params.sendEmail !== false;
    if (!shouldSendEmail) return;

    let recipientEmail = params.emailTo;
    let recipientName: string | undefined;

    if (!recipientEmail) {
      const userSnap = await db
        .collection("users")
        .doc(params.userId)
        .get()
        .catch(() => null);
      if (userSnap?.exists) {
        const u = userSnap.data() ?? {};
        if (typeof u.email === "string" && u.email.includes("@")) {
          recipientEmail = u.email;
        }
        if (typeof u.displayName === "string" && u.displayName.trim()) {
          recipientName = u.displayName.trim();
        }
      }
    }

    if (recipientEmail) {
      const meta = inferEmailMeta(params);
      const htmlContent = renderAntlersEmailHtml({
        category: meta.category,
        title: params.title,
        body: params.body,
        statusLabel: meta.statusLabel,
        statusTone: meta.statusTone,
        details: params.details,
        ctaLabel: meta.ctaLabel,
        ctaHref: params.href ?? "/dashboard",
        recipientName,
      });

      await sendTransactionalEmail({
        toEmail: recipientEmail,
        subject: params.emailSubject || `Antlers — ${params.title}`,
        htmlContent,
      }).catch(() => undefined);
    }
  } catch (err) {
    logger.warn("Notification creation failed (non-fatal)", {
      eventKey: params.eventKey,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
