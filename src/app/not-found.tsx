import Link from "next/link";
import { ArrowLeft, Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[82vh] flex-col items-center justify-center bg-[#f7f4ef] px-6 py-24 text-center text-[#1a1d1a]">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e5dfd4] bg-white text-[#b57734] shadow-xs">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#b57734]">
        404 — Page Not Found
      </p>
      <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold tracking-tight text-[#1a1d1a] sm:text-4xl">
        This trail doesn&apos;t exist
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5d615c]">
        The page or listing you&apos;re looking for may have moved, been removed,
        or is no longer publicly available.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/home"
          className="inline-flex items-center gap-2 rounded-full bg-[#1a1d1a] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#2f523e]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Explore Marketplace</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#dfd8cc] bg-white px-6 py-3 text-xs font-semibold text-[#1a1d1a] transition hover:border-[#b57734]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Landing</span>
        </Link>
      </div>
    </div>
  );
}
