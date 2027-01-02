export const CANONICAL_PRODUCTION_URL = "https://antlers-co.vercel.app";

const FORBIDDEN_EMAIL_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\.\d+\.\d+\.\d+$/,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
  /\.local$/i,
  /\.localhost$/i,
];

function isForbiddenEmailHost(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase();
  if (!clean) return true;
  if (FORBIDDEN_EMAIL_HOST_PATTERNS.some((re) => re.test(clean))) return true;
  // Reject ephemeral Vercel preview URLs like antlers-git-branch-user.vercel.app
  if (clean.endsWith(".vercel.app") && clean !== "antlers-co.vercel.app") {
    return true;
  }
  return false;
}

/**
 * Resolves the canonical public origin for metadataBase, robots.txt, and sitemap.xml.
 * Guarantees Vercel deployments never emit localhost canonicals even if
 * NEXT_PUBLIC_APP_URL was left unset or set to localhost.
 */
export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const vercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();

  if (process.env.VERCEL && (!envUrl || envUrl.includes("localhost"))) {
    if (vercelUrl) {
      return (
        vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`
      ).replace(/\/$/, "");
    }
    return CANONICAL_PRODUCTION_URL;
  }

  return (envUrl || "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Strictly resolves the canonical deployed HTTPS production origin for all outgoing
 * transactional emails. Never returns localhost, 127.0.0.1, 0.0.0.0, or dev hosts.
 */
export function getCanonicalEmailBaseUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_PRODUCTION_URL?.trim(),
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim(),
    process.env.NEXT_PUBLIC_APP_URL?.trim(),
  ].filter((v): v is string => Boolean(v));

  for (const raw of candidates) {
    try {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const parsed = new URL(normalized);
      if (parsed.protocol === "https:" && !isForbiddenEmailHost(parsed.hostname)) {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed env candidate
    }
  }

  return CANONICAL_PRODUCTION_URL;
}

const TRUSTED_EMAIL_IMAGE_HOSTS = new Set([
  "res.cloudinary.com",
  "antlers-co.vercel.app",
]);

function isInternalDevOrPreviewHost(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase();
  if (!clean) return false;
  if (FORBIDDEN_EMAIL_HOST_PATTERNS.some((re) => re.test(clean))) return true;
  if (clean.endsWith(".vercel.app") && clean !== "antlers-co.vercel.app") {
    return true;
  }
  return false;
}

/**
 * Resolves any relative path or internal URL into a validated canonical HTTPS
 * production URL safe for outgoing email HTML.
 * - Valid canonical production URLs are preserved.
 * - Internal localhost / 127.0.0.1 / Vercel preview URLs are normalized to production.
 * - Untrusted external URLs (and protocol-relative URLs) are REJECTED and fall back
 *   to `${base}/dashboard` rather than being allowed or having their path rewritten.
 */
export function resolveCanonicalEmailUrl(href?: string): string {
  const base = getCanonicalEmailBaseUrl();
  if (!href || !href.trim()) return `${base}/dashboard`;

  const trimmed = href.trim();

  // Reject protocol-relative URLs like //evil.example.com/phish
  if (trimmed.startsWith("//")) {
    return `${base}/dashboard`;
  }

  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return `${base}/dashboard`;
      }
      if (parsed.origin === base) {
        return parsed.toString();
      }
      if (isInternalDevOrPreviewHost(parsed.hostname)) {
        return `${base}${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
      // Untrusted external origin: reject cleanly instead of rewriting its path
      return `${base}/dashboard`;
    } catch {
      return `${base}/dashboard`;
    }
  }

  const safePath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${base}${safePath}`;
}

/**
 * Validates that an item image URL is a safe public HTTPS image on a trusted
 * media host suitable for transactional email clients.
 */
export function isSafeEmailImageUrl(url?: string): url is string {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.trim().toLowerCase();
    if (isForbiddenEmailHost(host)) return false;
    return TRUSTED_EMAIL_IMAGE_HOSTS.has(host);
  } catch {
    return false;
  }
}
