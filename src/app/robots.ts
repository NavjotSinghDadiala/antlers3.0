import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/home",
          "/what-we-offer",
          "/how-it-works",
          "/community",
          "/swap-events",
          "/games",
          "/blog",
          "/items/",
        ],
        disallow: [
          "/api/",
          "/dashboard",
          "/admin",
          "/signin",
          "/borrows/",
          "/swaps/",
          "/items/new",
          "/items/*/edit",
        ],
      },
    ],
    sitemap: `${baseUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
