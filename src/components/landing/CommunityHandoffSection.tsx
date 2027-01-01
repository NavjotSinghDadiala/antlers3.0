"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass, LayoutDashboard, LogIn } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { RevealSection } from "@/lib/motion/RevealSection";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

export function CommunityHandoffSection() {
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  return (
    <section
      id="community-handoff"
      aria-label="Enter Antlers Community"
      className="relative overflow-hidden border-t border-[#E8DFD1] bg-[#F6F0E6] px-4 py-24 text-[#34352F] dark:border-[#faf6f1]/10 dark:bg-[#120f0d] dark:text-[#faf6f1] sm:px-6 lg:px-10 lg:py-28"
    >
      {/* Light Mode: Soft editorial community lifestyle photo; Dark Mode: Original footer horizon */}
      <Image
        src={ANTLERS_MEDIA.editorialCommunityTable}
        alt="Antlers community sharing table"
        fill
        loading="lazy"
        sizes="100vw"
        className="object-cover object-center opacity-28 dark:hidden"
      />
      <Image
        src={ANTLERS_MEDIA.footer}
        alt="Antlers community horizon"
        fill
        loading="lazy"
        sizes="100vw"
        className="hidden object-cover object-center opacity-30 dark:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF0F0]/78 via-[#F6F0E6]/82 to-[#F8F5EF] dark:from-[#120f0d] dark:via-[#1a1411]/75 dark:to-[#120f0d]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FBF5E4]/75 blur-3xl dark:opacity-0"
      />

      <div className="relative z-10 mx-auto max-w-4xl">
        <RevealSection className="rounded-3xl border border-[#F0CBBF] bg-white/92 p-8 text-center shadow-[0_24px_60px_-18px_rgba(184,93,66,0.16)] backdrop-blur-md dark:border-[#d99b52]/25 dark:bg-[#16110e]/88 dark:shadow-2xl sm:p-12">
          <Image
            src={ANTLERS_MEDIA.logoSmall}
            alt="Antlers Logo"
            width={64}
            height={64}
            loading="lazy"
            className="mx-auto h-14 w-auto object-contain"
          />

          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.24em] text-[#B85D42] dark:text-[#ecc086]">
            Where Everything Begins
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight text-[#34352F] dark:text-[#faf6f1] sm:text-4xl md:text-5xl">
            Ready to Explore Antlers?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6] sm:text-base">
            Borrow what you need, lend what sits idle.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-full bg-[#B85D42] px-7 py-3 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9F4C34] dark:bg-[#d99b52] dark:text-[#120f0d] dark:shadow-lg dark:hover:bg-[#ecc086]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Explore Collection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-[#E8DFD1] bg-[#F8F5EF] px-7 py-3 text-sm font-semibold text-[#34352F] transition-colors hover:border-[#D47D61] hover:bg-[#FCEEE9] hover:text-[#B85D42] dark:border-[#faf6f1]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] dark:hover:border-[#d99b52] dark:hover:bg-[#d99b52]/15"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Go to Dashboard</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn("/home")}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E8DFD1] bg-[#F8F5EF] px-7 py-3 text-sm font-semibold text-[#34352F] transition-colors hover:border-[#D47D61] hover:bg-[#FCEEE9] hover:text-[#B85D42] disabled:opacity-60 dark:border-[#faf6f1]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] dark:hover:border-[#d99b52] dark:hover:bg-[#d99b52]/15"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isAuthenticating ? "Signing in..." : "Login with Google"}
                </span>
              </button>
            )}
          </div>
        </RevealSection>

        <footer className="mt-12 text-center text-xs text-[#7D7B72] dark:text-[#a6988a]">
          © {new Date().getFullYear()} Antlers — Where Everything Begins.
        </footer>
      </div>
    </section>
  );
}
