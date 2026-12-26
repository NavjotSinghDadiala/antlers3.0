/**
 * Custom Next.js Image loader that serves Cloudinary assets directly from
 * res.cloudinary.com at the exact responsive width requested by `sizes`
 * with `f_auto,q_auto:eco,c_limit` — eliminating double compression via /_next/image.
 *
 * Uses plain .js so both `next dev --turbopack` and `next build` bind `loaderFile` cleanly.
 * @param {{ src: string; width: number; quality?: number }} params
 */
export default function cloudinaryImageLoader({ src, width, quality }) {
  if (src.includes("res.cloudinary.com/") && src.includes("/image/upload/")) {
    const q = quality ? `q_${quality}` : "q_auto:eco";
    // Replace any existing transform segment (not starting with v<digits>/) before the asset path
    return src.replace(
      /\/image\/upload\/(?:(?!v\d+\/|antlers3\/)[^/]+\/)?/,
      `/image/upload/f_auto,${q},w_${width},c_limit/`
    );
  }

  // Pass through local static assets or Google avatar URLs unchanged
  return src;
}
