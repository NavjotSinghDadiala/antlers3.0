/**
 * Custom Next.js Image loader that serves Cloudinary assets directly from
 * res.cloudinary.com at the exact responsive width requested by `sizes`
 * with `f_auto,q_auto:eco,c_limit` — eliminating double compression via /_next/image.
 *
 * For local static assets and Google avatars, appends width metadata cleanly
 * so Next.js verifies responsive width handling without spurious warnings.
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

  // Local static assets under /assets/ or /branding/: append ?w= so Next.js
  // sees width implemented while static file serving ignores the query string
  if (src.startsWith("/")) {
    return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
  }

  return src;
}
