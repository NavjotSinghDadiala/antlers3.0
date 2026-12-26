import { createHash } from "crypto";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { sendTransactionalEmail } from "@/lib/integrations/brevo";
import { logger } from "@/lib/logger";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface CreateNotificationParams {
  userId: string;
  title: string;
  body: string;
  href?: string;
  /** Deterministic key preventing duplicate notifications on retried requests */
  eventKey: string;
  /** Optional milestone email via Brevo (fail-open) */
  emailTo?: string;
  emailSubject?: string;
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

    if (params.emailTo && params.emailSubject) {
      const safeTitle = escapeHtml(params.title);
      const safeBody = escapeHtml(params.body);
      await sendTransactionalEmail({
        toEmail: params.emailTo,
        subject: params.emailSubject,
        htmlContent: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1a1d1a;">
          <h2 style="margin:0 0 12px;color:#2f523e;">${safeTitle}</h2>
          <p style="margin:0 0 20px;line-height:1.6;color:#4a4e49;">${safeBody}</p>
          <p style="font-size:12px;color:#8a867e;">Antlers Community Sharing Platform</p>
        </div>`,
      }).catch(() => undefined);
    }
  } catch (err) {
    logger.warn("Notification creation failed (non-fatal)", {
      eventKey: params.eventKey,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
