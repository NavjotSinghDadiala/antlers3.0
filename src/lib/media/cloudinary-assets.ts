/**
 * Centralized Cloudinary delivery helpers for Antlers 3.0.
 * Cloud name is public (embedded in every res.cloudinary.com URL);
 * API keys and secrets remain strictly server-only in src/lib/integrations/cloudinary.ts.
 */
const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "dozs9nea8";

export function cloudinaryUrl(
  publicId: string,
  options?: { width?: number; quality?: string; crop?: "limit" | "fill" }
): string {
  const transforms = ["f_auto", `q_${options?.quality ?? "auto"}`, "dpr_auto"];
  if (options?.width) {
    transforms.push(`w_${options.width}`);
    transforms.push(`c_${options.crop ?? "limit"}`);
  }
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/${transforms.join(",")}/${publicId}`;
}

/**
 * Injects responsive Cloudinary optimizations (f_auto,q_auto,dpr_auto,w_<width>)
 * into an already-uploaded res.cloudinary.com URL without double-transforming.
 */
export function optimizeCloudinaryUrl(url: string, width = 800): string {
  if (!url || !url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) {
    return url;
  }
  if (url.includes("/image/upload/f_auto")) {
    return url;
  }
  return url.replace(
    "/image/upload/",
    `/image/upload/f_auto,q_auto,dpr_auto,w_${width},c_limit/`
  );
}

/**
 * Verified static Antlers raster assets hosted on Cloudinary (`antlers3/static/*`).
 * Original files in public/assets remain preserved as reference/favicon fallbacks.
 */
export const ANTLERS_MEDIA = {
  logoSmall: cloudinaryUrl("antlers3/static/antlers-logo", { width: 120 }),
  logoMedium: cloudinaryUrl("antlers3/static/antlers-logo", { width: 256 }),
  emblemSmall: cloudinaryUrl("antlers3/static/antlers-emblem", { width: 140 }),
  emblemMedium: cloudinaryUrl("antlers3/static/antlers-emblem", { width: 280 }),
  antlers1: cloudinaryUrl("antlers3/static/antlers1", { width: 1200 }),
  antlers2: cloudinaryUrl("antlers3/static/antlers2", { width: 1200 }),
  antlers3: cloudinaryUrl("antlers3/static/antlers3", { width: 1200 }),
  antlers4: cloudinaryUrl("antlers3/static/antlers4", { width: 1200 }),
  background1: cloudinaryUrl("antlers3/static/background1", { width: 1080 }),
  background2: cloudinaryUrl("antlers3/static/background2", { width: 1200 }),
  footer: cloudinaryUrl("antlers3/static/footer", { width: 1200 }),
  hero: cloudinaryUrl("antlers3/static/hero", { width: 640 }),
  /* Compressed local WebP editorial lifestyle photography for Light Mode V2 */
  editorialHeroSunlit: "/assets/editorial/hero-sunlit.webp",
  editorialCommunityTable: "/assets/editorial/community-table.webp",
  editorialSwapCelebration: "/assets/editorial/swap-celebration.webp",
  editorialDiscoveryShelf: "/assets/editorial/discovery-shelf.webp",
  /* Optimized user-supplied Light Mode Pinterest collage backdrops */
  whiteBg1: "/assets/editorial/whitebg1.webp",
  whiteBg2: "/assets/editorial/whitebg2.webp",
} as const;
