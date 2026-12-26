import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/site-url";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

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
          "/games/mystery-box/*/contribute",
          "/games/mystery-box/*/my-box",
          "/games/mystery-box/*/reveal",
        ],
      },
    ],
    sitemap: `${baseUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
