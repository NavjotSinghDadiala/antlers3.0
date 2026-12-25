"use client";

import type { ImageLoaderProps } from "next/image";

/**
 * Custom Next.js Image loader that serves Cloudinary assets directly from
 * res.cloudinary.com at the exact responsive width requested by `sizes`
 * with `f_auto,q_auto:good,c_limit` — eliminating double compression via /_next/image.
 */
export default function cloudinaryImageLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  if (src.includes("res.cloudinary.com/") && src.includes("/image/upload/")) {
    const q = quality ? `q_${quality}` : "q_auto:good";
    // Replace any existing transform segment (not starting with v<digits>/) before the asset path
    return src.replace(
      /\/image\/upload\/(?:(?!v\d+\/|antlers3\/)[^/]+\/)?/,
      `/image/upload/f_auto,${q},w_${width},c_limit/`
    );
  }

  // Pass through local static assets or Google avatar URLs unchanged
  return src;
}
