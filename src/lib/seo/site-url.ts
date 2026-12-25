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
    return "https://antlers-co.vercel.app";
  }

  return (envUrl || "http://localhost:3000").replace(/\/$/, "");
}
