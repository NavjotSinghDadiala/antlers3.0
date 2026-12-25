import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[78vh] flex-col items-center justify-center px-6 pt-24 text-center">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#d99b52]">
        <Compass className="h-7 w-7" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d99b52]">
        404 — Page Not Found
      </p>
      <h1 className="mt-3 font-[family-name:var(--font-jakarta)] text-3xl font-semibold tracking-tight text-[#f5f3ee] sm:text-4xl">
        This path doesn&apos;t exist yet
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#a3b0aa]">
        The page you&apos;re looking for may have moved as we build Antlers 3.0.
        Head back to the landing page to explore.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#f5f3ee] px-6 py-3 text-sm font-semibold text-[#0b100e] transition hover:bg-[#ecc086]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Antlers
      </Link>
    </div>
  );
}
