import { AppError } from "@/lib/api/response";

export function assertSameOrigin(request: Request): void {
  const host = request.headers.get("host");
  if (!host) return;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== host) {
        throw new AppError(
          "Cross-origin request rejected.",
          403,
          "CSRF_ORIGIN_MISMATCH"
        );
      }
      return;
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError("Invalid request origin.", 403, "INVALID_ORIGIN");
    }
  }

  // Fallback check on Referer when Origin is absent on mutating requests
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      if (new URL(referer).host !== host) {
        throw new AppError(
          "Cross-origin referer rejected.",
          403,
          "CSRF_ORIGIN_MISMATCH"
        );
      }
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError("Invalid request referer.", 403, "INVALID_ORIGIN");
    }
  }
}
