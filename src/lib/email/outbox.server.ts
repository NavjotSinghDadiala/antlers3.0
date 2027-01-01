import { createHash, randomUUID } from "crypto";
import {
  renderAntlersEmailHtml,
  type AntlersEmailTemplateParams,
} from "@/lib/email/templates.server";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { sendTransactionalEmail } from "@/lib/integrations/brevo";
import { logger } from "@/lib/logger";

export const EMAIL_OUTBOX_COLLECTION = "emailOutbox";
export const EMAIL_OUTBOX_MAX_ATTEMPTS = 5;
export const EMAIL_OUTBOX_LEASE_MS = 60_000;

/** Controlled exponential backoff schedule (ms) after failed attempts 1..4 */
const BACKOFF_SCHEDULE_MS = [
  30_000,      // Attempt 1 failed -> retry in 30s
  120_000,     // Attempt 2 failed -> retry in 2m
  600_000,     // Attempt 3 failed -> retry in 10m
  1_800_000,   // Attempt 4 failed -> retry in 30m
];

export type EmailOutboxStatus = "PENDING" | "PROCESSING" | "SENT" | "FAILED";

export interface EnqueueEmailJobParams {
  userId: string;
  eventKey: string;
  subject: string;
  /** Optional explicit recipient; if omitted, resolved from users/{userId} at dispatch time */
  toEmail?: string;
  template: AntlersEmailTemplateParams;
}

export interface EmailOutboxRecord {
  docId: string;
  userId: string;
  eventKey: string;
  subject: string;
  toEmail?: string;
  template: AntlersEmailTemplateParams;
  status: EmailOutboxStatus;
  attempts: number;
  maxAttempts: number;
  nextAttemptAt: string;
  leaseOwner: string | null;
  leaseUntil: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
  sentAt: string | null;
}

export function buildEmailOutboxDocId(userId: string, eventKey: string): string {
  return createHash("sha256")
    .update(`${userId}:${eventKey}`)
    .digest("hex")
    .slice(0, 32);
}

export function computeNextBackoffMs(attempts: number): number {
  const idx = Math.max(0, Math.min(attempts - 1, BACKOFF_SCHEDULE_MS.length - 1));
  return BACKOFF_SCHEDULE_MS[idx];
}

function isAlreadyExistsError(err: unknown): boolean {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? (err as { code?: unknown }).code
      : undefined;
  return (
    code === 6 ||
    code === "ALREADY_EXISTS" ||
    (err instanceof Error && /already exists/i.test(err.message))
  );
}

export function buildEmailOutboxRecord(
  params: EnqueueEmailJobParams,
  now = new Date().toISOString()
): EmailOutboxRecord {
  const docId = buildEmailOutboxDocId(params.userId, params.eventKey);
  return {
    docId,
    userId: params.userId,
    eventKey: params.eventKey,
    subject: params.subject,
    ...(params.toEmail ? { toEmail: params.toEmail } : {}),
    template: params.template,
    status: "PENDING",
    attempts: 0,
    maxAttempts: EMAIL_OUTBOX_MAX_ATTEMPTS,
    nextAttemptAt: now,
    leaseOwner: null,
    leaseUntil: null,
    lastError: null,
    createdAt: now,
    updatedAt: now,
    sentAt: null,
  };
}

/**
 * Durably persists a PENDING email job keyed by sha256(userId:eventKey).
 * Atomic create-if-not-exists preserves eventKey deduplication while
 * decoupling email delivery state from the in-app notifications collection.
 */
export async function enqueueEmailJob(
  params: EnqueueEmailJobParams
): Promise<{ docId: string; enqueued: boolean }> {
  const docId = buildEmailOutboxDocId(params.userId, params.eventKey);
  if (!isFirebaseAdminConfigured()) {
    return { docId, enqueued: false };
  }

  const db = getAdminDb();
  const ref = db.collection(EMAIL_OUTBOX_COLLECTION).doc(docId);
  const record = buildEmailOutboxRecord(params);

  try {
    await ref.create(record);
    return { docId, enqueued: true };
  } catch (err) {
    if (isAlreadyExistsError(err)) {
      return { docId, enqueued: false };
    }
    throw err;
  }
}

export type ProcessEmailJobOutcome =
  | { status: "SENT" }
  | { status: "RETRY_SCHEDULED"; nextAttemptAt: string; attempts: number }
  | { status: "FAILED"; attempts: number }
  | { status: "SKIPPED"; reason: string };

/**
 * Atomically claims a PENDING (or lease-expired PROCESSING) email job via a
 * Firestore transaction, sends it through Brevo outside the transaction, and
 * transitions the job to SENT, PENDING (with exponential backoff), or FAILED.
 *
 * Lease protection prevents two concurrent workers from processing the same job.
 * Note: Because Brevo does not support client-supplied idempotency keys, a
 * worker crash or network timeout AFTER Brevo accepts the HTTP request can
 * cause at-least-once delivery when the expired lease is reclaimed.
 */
export async function claimAndProcessEmailJob(
  docId: string,
  options?: { ignoreBackoff?: boolean; nowMs?: number }
): Promise<ProcessEmailJobOutcome> {
  if (!isFirebaseAdminConfigured()) {
    return { status: "SKIPPED", reason: "firebase_unconfigured" };
  }

  const db = getAdminDb();
  const ref = db.collection(EMAIL_OUTBOX_COLLECTION).doc(docId);
  const claimId = randomUUID();
  const nowMs = options?.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const leaseUntilIso = new Date(nowMs + EMAIL_OUTBOX_LEASE_MS).toISOString();

  // 1. Atomically claim the job with a bounded lease
  const claimed = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      return { claimed: false as const, reason: "not_found" };
    }
    const data = snap.data() as Partial<EmailOutboxRecord>;
    const status = data.status ?? "PENDING";

    if (status === "SENT" || status === "FAILED") {
      return { claimed: false as const, reason: `terminal_${status.toLowerCase()}` };
    }

    if (status === "PROCESSING") {
      const leaseExpMs = data.leaseUntil ? Date.parse(data.leaseUntil) : 0;
      if (Number.isFinite(leaseExpMs) && leaseExpMs > nowMs) {
        return { claimed: false as const, reason: "lease_active" };
      }
    }

    if (status === "PENDING" && !options?.ignoreBackoff) {
      const nextMs = data.nextAttemptAt ? Date.parse(data.nextAttemptAt) : 0;
      if (Number.isFinite(nextMs) && nextMs > nowMs) {
        return { claimed: false as const, reason: "backoff_active" };
      }
    }

    const attempts = Number(data.attempts ?? 0) + 1;
    const maxAttempts = Number(data.maxAttempts ?? EMAIL_OUTBOX_MAX_ATTEMPTS);
    if (attempts > maxAttempts) {
      tx.update(ref, {
        status: "FAILED",
        leaseOwner: null,
        leaseUntil: null,
        updatedAt: nowIso,
      });
      return { claimed: false as const, reason: "max_attempts_exceeded" };
    }

    tx.update(ref, {
      status: "PROCESSING",
      attempts,
      leaseOwner: claimId,
      leaseUntil: leaseUntilIso,
      updatedAt: nowIso,
    });

    return {
      claimed: true as const,
      attempts,
      maxAttempts,
      userId: String(data.userId ?? ""),
      subject: String(data.subject ?? "Antlers Update"),
      toEmail: typeof data.toEmail === "string" ? data.toEmail : undefined,
      template: data.template as AntlersEmailTemplateParams,
    };
  });

  if (!claimed.claimed) {
    return { status: "SKIPPED", reason: claimed.reason };
  }

  // 2. Resolve recipient email/displayName if not explicitly provided
  let toEmail = claimed.toEmail;
  let recipientName = claimed.template?.recipientName;

  if (!toEmail || !recipientName) {
    const userSnap = await db
      .collection("users")
      .doc(claimed.userId)
      .get()
      .catch(() => null);
    if (userSnap?.exists) {
      const u = userSnap.data() ?? {};
      if (!toEmail && typeof u.email === "string" && u.email.includes("@")) {
        toEmail = u.email;
      }
      if (!recipientName && typeof u.displayName === "string" && u.displayName.trim()) {
        recipientName = u.displayName.trim();
      }
    }
  }

  let sent = false;
  let errorMsg: string | null = null;

  if (!toEmail) {
    errorMsg = "Recipient email unavailable";
  } else {
    try {
      const htmlContent = renderAntlersEmailHtml({
        ...claimed.template,
        recipientName,
      });
      const result = await sendTransactionalEmail({
        toEmail,
        subject: claimed.subject,
        htmlContent,
      });
      sent = result.sent;
      if (!sent) {
        errorMsg = "Brevo transactional email delivery returned sent=false";
      }
    } catch (err) {
      sent = false;
      errorMsg = err instanceof Error ? err.message.slice(0, 180) : "Brevo send threw";
    }
  }

  // 3. Finalize state transition guarded by leaseOwner CAS
  const doneMs = options?.nowMs !== undefined ? options.nowMs + 1 : Date.now();
  const doneIso = new Date(doneMs).toISOString();

  if (sent) {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists || snap.data()?.leaseOwner !== claimId) return;
      tx.update(ref, {
        status: "SENT",
        leaseOwner: null,
        leaseUntil: null,
        lastError: null,
        sentAt: doneIso,
        updatedAt: doneIso,
      });
    });
    return { status: "SENT" };
  }

  // Permanent failure if recipient email does not exist or max attempts reached
  const exhausted = !toEmail || claimed.attempts >= claimed.maxAttempts;
  const nextAttemptIso = new Date(
    doneMs + computeNextBackoffMs(claimed.attempts)
  ).toISOString();

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data()?.leaseOwner !== claimId) return;
    if (exhausted) {
      tx.update(ref, {
        status: "FAILED",
        leaseOwner: null,
        leaseUntil: null,
        lastError: errorMsg,
        updatedAt: doneIso,
      });
    } else {
      tx.update(ref, {
        status: "PENDING",
        nextAttemptAt: nextAttemptIso,
        leaseOwner: null,
        leaseUntil: null,
        lastError: errorMsg,
        updatedAt: doneIso,
      });
    }
  });

  if (exhausted) {
    logger.warn("Email outbox job permanently failed", {
      docId,
      attempts: claimed.attempts,
      error: errorMsg,
    });
    return { status: "FAILED", attempts: claimed.attempts };
  }

  logger.warn("Email outbox job scheduled for retry", {
    docId,
    attempts: claimed.attempts,
    nextAttemptAt: nextAttemptIso,
  });
  return {
    status: "RETRY_SCHEDULED",
    nextAttemptAt: nextAttemptIso,
    attempts: claimed.attempts,
  };
}

/**
 * Drains due PENDING jobs and lease-expired PROCESSING jobs from emailOutbox.
 * Safe to invoke from an admin action or scheduled cron endpoint.
 */
export async function drainPendingEmailOutbox(
  limit = 20,
  nowMs = Date.now()
): Promise<{
  scanned: number;
  sent: number;
  retried: number;
  failed: number;
  skipped: number;
}> {
  if (!isFirebaseAdminConfigured()) {
    return { scanned: 0, sent: 0, retried: 0, failed: 0, skipped: 0 };
  }

  const db = getAdminDb();
  const bounded = Math.max(1, Math.min(limit, 50));

  const [pendingSnap, processingSnap] = await Promise.all([
    db
      .collection(EMAIL_OUTBOX_COLLECTION)
      .where("status", "==", "PENDING")
      .limit(bounded)
      .get(),
    db
      .collection(EMAIL_OUTBOX_COLLECTION)
      .where("status", "==", "PROCESSING")
      .limit(Math.min(bounded, 10))
      .get(),
  ]);

  const candidateIds = new Set<string>();
  for (const doc of pendingSnap.docs) {
    const d = doc.data();
    const nextMs = typeof d.nextAttemptAt === "string" ? Date.parse(d.nextAttemptAt) : 0;
    if (!Number.isFinite(nextMs) || nextMs <= nowMs) {
      candidateIds.add(doc.id);
    }
  }
  for (const doc of processingSnap.docs) {
    const d = doc.data();
    const leaseMs = typeof d.leaseUntil === "string" ? Date.parse(d.leaseUntil) : 0;
    if (!Number.isFinite(leaseMs) || leaseMs <= nowMs) {
      candidateIds.add(doc.id);
    }
  }

  let sent = 0;
  let retried = 0;
  let failed = 0;
  let skipped = 0;

  for (const id of candidateIds) {
    const outcome = await claimAndProcessEmailJob(id, { nowMs });
    if (outcome.status === "SENT") sent++;
    else if (outcome.status === "RETRY_SCHEDULED") retried++;
    else if (outcome.status === "FAILED") failed++;
    else skipped++;
  }

  return {
    scanned: candidateIds.size,
    sent,
    retried,
    failed,
    skipped,
  };
}
