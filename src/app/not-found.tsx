import Link from "next/link";
import { ArrowLeft, Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="antlers-organic-canvas flex min-h-[82vh] flex-col items-center justify-center px-6 py-24 text-center">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DCE8D8] bg-[#E9F1E7] text-[#244B38] shadow-xs dark:border-[#d99b52]/30 dark:bg-[#1a1411] dark:text-[#ecc086]">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#687C50] dark:text-[#ecc086]">
        404 — Page Not Found
      </p>
      <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold tracking-tight text-[#29332D] dark:text-[#faf6f1] sm:text-4xl">
        This trail doesn&apos;t exist
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6]">
        The page or listing you&apos;re looking for may have moved, been removed,
        or is no longer publicly available.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/home"
          className="inline-flex items-center gap-2 rounded-full bg-[#244B38] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#315C43] dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Explore Marketplace</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#29332D]/18 bg-white px-6 py-3 text-xs font-semibold text-[#29332D] transition hover:border-[#244B38]/45 hover:bg-[#E9F1E7] dark:border-[#faf6f1]/25 dark:bg-[#16110e] dark:text-[#faf6f1] dark:hover:border-[#d99b52]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Landing</span>
        </Link>
      </div>
    </div>
  );
}
