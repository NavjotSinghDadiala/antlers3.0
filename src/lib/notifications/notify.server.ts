import {
  buildEmailOutboxDocId,
  buildEmailOutboxRecord,
  claimAndProcessEmailJob,
  EMAIL_OUTBOX_COLLECTION,
} from "@/lib/email/outbox.server";
import {
  escapeEmailHtml,
  type EmailDetailRow,
  type EmailStatusTone,
} from "@/lib/email/templates.server";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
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
  /** Optional HTTPS item thumbnail URL for item-related email templates */
  itemImageUrl?: string;
  /** Optional alt text for the item thumbnail in email templates */
  itemImageAlt?: string;
  /** Optional canonical item detail href for the clickable email thumbnail */
  itemHref?: string;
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
    const docId = buildEmailOutboxDocId(params.userId, params.eventKey);
    const notifRef = db.collection("notifications").doc(docId);
    const outboxRef = db.collection(EMAIL_OUTBOX_COLLECTION).doc(docId);
    const shouldSendEmail = params.sendEmail !== false;
    const now = new Date().toISOString();
    const meta = shouldSendEmail ? inferEmailMeta(params) : null;

    // Atomically co-commit the in-app notification and the PENDING emailOutbox
    // job in a single Firestore transaction. Eliminates the crash window between
    // notification creation and email enqueue while preserving deterministic
    // eventKey deduplication across retries and concurrent callers.
    const { emailEnqueued } = await db.runTransaction(async (tx) => {
      const [notifSnap, outboxSnap] = await Promise.all([
        tx.get(notifRef),
        shouldSendEmail ? tx.get(outboxRef) : Promise.resolve(null),
      ]);

      if (!notifSnap.exists) {
        tx.set(notifRef, {
          userId: params.userId,
          title: params.title,
          body: params.body,
          href: params.href ?? "/dashboard",
          eventKey: params.eventKey,
          isRead: false,
          createdAt: now,
        });
      }

      if (shouldSendEmail && meta && outboxSnap && !outboxSnap.exists) {
        const record = buildEmailOutboxRecord(
          {
            userId: params.userId,
            eventKey: params.eventKey,
            subject: params.emailSubject || `Antlers — ${params.title}`,
            toEmail: params.emailTo,
            template: {
              category: meta.category,
              title: params.title,
              body: params.body,
              statusLabel: meta.statusLabel,
              statusTone: meta.statusTone,
              details: params.details,
              ctaLabel: meta.ctaLabel,
              ctaHref: params.href ?? "/dashboard",
              ...(params.itemImageUrl ? { itemImageUrl: params.itemImageUrl } : {}),
              ...(params.itemImageAlt ? { itemImageAlt: params.itemImageAlt } : {}),
              ...(params.itemHref ? { itemHref: params.itemHref } : {}),
            },
          },
          now
        );
        tx.set(outboxRef, record);
        return { emailEnqueued: true };
      }

      return { emailEnqueued: false };
    });

    if (emailEnqueued) {
      await claimAndProcessEmailJob(docId, { ignoreBackoff: true }).catch(
        () => undefined
      );
    }
  } catch (err) {
    logger.warn("Notification creation failed (non-fatal)", {
      eventKey: params.eventKey,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
