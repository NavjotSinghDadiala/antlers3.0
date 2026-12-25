const PENDING_RETURN_KEY = "antlers_pending_return_to";
const DEFAULT_RETURN_PATH = "/dashboard";

/**
 * Validates that a return destination is a safe, relative internal path
 * to prevent open-redirect vulnerabilities.
 */
export function sanitizeReturnTo(
  raw: string | null | undefined,
  fallback = DEFAULT_RETURN_PATH
): string {
  if (!raw || typeof raw !== "string") {
    return fallback;
  }

  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) {
    return fallback;
  }

  // Block protocol-relative URLs (//evil.com), backslashes, embedded schemes,
  // or direct API endpoints (never auto-execute mutations on auth return)
  if (
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    trimmed.startsWith("/api/") ||
    trimmed === "/api" ||
    /^\/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
  ) {
    return fallback;
  }

  return trimmed;
}

export function persistPendingReturnTo(path: string): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(PENDING_RETURN_KEY, sanitizeReturnTo(path));
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

export function consumePendingReturnTo(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = sessionStorage.getItem(PENDING_RETURN_KEY);
    sessionStorage.removeItem(PENDING_RETURN_KEY);
    return stored ? sanitizeReturnTo(stored) : null;
  } catch {
    return null;
  }
}
