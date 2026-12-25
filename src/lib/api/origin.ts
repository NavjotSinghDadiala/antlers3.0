import { AppError } from "@/lib/api/response";

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return;

  try {
    if (new URL(origin).host !== host) {
      throw new AppError(
        "Cross-origin request rejected.",
        403,
        "CSRF_ORIGIN_MISMATCH"
      );
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("Invalid request origin.", 403, "INVALID_ORIGIN");
  }
}
