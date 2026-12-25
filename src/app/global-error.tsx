"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function RootGlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root layout error boundary:", error.message);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-[#f7f4ef] px-6 text-[#1a1d1a] antialiased">
        <div className="w-full max-w-md rounded-2xl border border-[#e5dfd4] bg-white p-8 text-center shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#b57734]">
            Antlers Recovery
          </p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#1a1d1a]">
            Something went unexpectedly wrong
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5d615c]">
            We encountered a problem rendering this page. Your account and data
            are safe. Try reloading below.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="cursor-pointer rounded-full bg-[#1a1d1a] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2f523e]"
            >
              Try Again
            </button>
            <Link
              href="/"
              className="rounded-full border border-[#dfd8cc] px-5 py-2.5 text-xs font-semibold text-[#1a1d1a] hover:bg-[#f7f4ef]"
            >
              Return Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
