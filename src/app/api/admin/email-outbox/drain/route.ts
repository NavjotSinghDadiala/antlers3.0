import { timingSafeEqual } from "crypto";
import { assertSameOrigin } from "@/lib/api/origin";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/rbac";
import { drainPendingEmailOutbox } from "@/lib/email/outbox.server";

function isAuthorizedCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return false;
  const token = header.slice("Bearer ".length).trim();
  if (token.length !== secret.length) return false;
  try {
    return timingSafeEqual(Buffer.from(token), Buffer.from(secret));
  } catch {
    return false;
  }
}

/**
 * Protected drain endpoint for retrying due PENDING / lease-expired PROCESSING
 * jobs in the Firestore emailOutbox collection.
 * Accepts either a verified CRON_SECRET Bearer token (for scheduled execution)
 * or an authenticated allowlisted admin session.
 */
export async function POST(request: Request) {
  try {
    const isCron = isAuthorizedCronRequest(request);
    if (!isCron) {
      assertSameOrigin(request);
      await requireAdmin();
    }

    const summary = await drainPendingEmailOutbox(25);
    return apiSuccess(summary, "Email outbox drain completed.");
  } catch (error) {
    return apiError(error);
  }
}
