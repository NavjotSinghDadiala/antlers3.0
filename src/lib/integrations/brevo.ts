import { logger } from "@/lib/logger";

export function isBrevoConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL);
}

export function sanitizeEmailSubject(subject: string): string {
  return subject.replace(/[\r\n]+/g, " ").trim().slice(0, 200);
}

export function isSafeRecipientEmail(email: string): boolean {
  if (!email || /[\r\n\s]/.test(email) || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function sendTransactionalEmail(params: {
  toEmail: string;
  subject: string;
  htmlContent: string;
}): Promise<{ sent: boolean }> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "Antlers";

  if (!apiKey || !senderEmail) {
    logger.warn("Brevo is not configured; skipping transactional email.");
    return { sent: false };
  }

  if (!isSafeRecipientEmail(params.toEmail)) {
    logger.warn("Rejected unsafe transactional email recipient.");
    return { sent: false };
  }

  const safeSubject = sanitizeEmailSubject(params.subject);
  if (!safeSubject) {
    return { sent: false };
  }

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to: [{ email: params.toEmail }],
        subject: safeSubject,
        htmlContent: params.htmlContent,
      }),
    });

    if (!response.ok) {
      logger.error("Brevo email delivery failed", { status: response.status });
      return { sent: false };
    }

    return { sent: true };
  } catch (error) {
    logger.error("Brevo email request threw (fail-open)", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return { sent: false };
  }
}
