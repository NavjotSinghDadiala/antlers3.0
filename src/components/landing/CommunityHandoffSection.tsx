"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass, LayoutDashboard, LogIn, PackageOpen } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { RevealSection } from "@/lib/motion/RevealSection";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

export function CommunityHandoffSection() {
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  return (
    <section
      id="community-handoff"
      aria-label="Enter Antlers Community"
      className="relative overflow-hidden border-t border-[#E8E8DF] bg-[#F8F8F2] px-4 py-24 text-[#29332D] dark:border-[#faf6f1]/10 dark:bg-[#120f0d] dark:text-[#faf6f1] sm:px-6 lg:px-10 lg:py-28"
    >
      {/* Original Antlers footer atmosphere */}
      <Image
        src={ANTLERS_MEDIA.footer}
        alt="Antlers community horizon"
        fill
        loading="lazy"
        sizes="100vw"
        className="object-cover object-center opacity-16 dark:opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/80 via-[#F8F8F2]/85 to-[#F3F3E9] dark:from-[#120f0d] dark:via-[#1a1411]/75 dark:to-[#120f0d]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DCE8D8]/55 blur-3xl dark:opacity-0"
      />

      <div className="relative z-10 mx-auto max-w-4xl">
        <RevealSection className="rounded-3xl border border-[#DCE8D8] bg-white/90 p-8 text-center shadow-[0_24px_60px_-18px_rgba(36,75,56,0.16)] backdrop-blur-md dark:border-[#d99b52]/25 dark:bg-[#16110e]/88 dark:shadow-2xl sm:p-12">
          <Image
            src={ANTLERS_MEDIA.logoSmall}
            alt="Antlers Logo"
            width={64}
            height={64}
            loading="lazy"
            className="mx-auto h-14 w-auto object-contain"
          />

          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.24em] text-[#687C50] dark:text-[#ecc086]">
            Community Sharing Platform
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight text-[#29332D] dark:text-[#faf6f1] sm:text-4xl md:text-5xl">
            Ready to Explore Antlers?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6] sm:text-base">
            Browse the collection freely without an account, or sign in with
            Google whenever you are ready to borrow, lend, or join a swap.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-full bg-[#244B38] px-7 py-3 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#315C43] dark:bg-[#d99b52] dark:text-[#120f0d] dark:shadow-lg dark:hover:bg-[#ecc086]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Explore Collection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-[#29332D]/18 bg-[#F8F8F2] px-7 py-3 text-sm font-semibold text-[#29332D] transition-colors hover:border-[#244B38]/45 hover:bg-[#E9F1E7] dark:border-[#faf6f1]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] dark:hover:border-[#d99b52] dark:hover:bg-[#d99b52]/15"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Go to Dashboard</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn("/home")}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#29332D]/18 bg-[#F8F8F2] px-7 py-3 text-sm font-semibold text-[#29332D] transition-colors hover:border-[#244B38]/45 hover:bg-[#E9F1E7] disabled:opacity-60 dark:border-[#faf6f1]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] dark:hover:border-[#d99b52] dark:hover:bg-[#d99b52]/15"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isAuthenticating ? "Signing in..." : "Login with Google"}
                </span>
              </button>
            )}
          </div>

          {/* Honest real-data community status card (zero fabricated listings/metrics) */}
          <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-[#E8E8DF] bg-[#F8F8F2] p-5 text-left dark:border-[#faf6f1]/10 dark:bg-[#120f0d]/75 sm:flex sm:items-center sm:gap-4">
            <span className="mb-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE8D8] bg-[#E9F1E7] text-[#244B38] dark:border-[#d99b52]/30 dark:bg-[#d99b52]/12 dark:text-[#ecc086] sm:mb-0">
              <PackageOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#29332D] dark:text-[#faf6f1]">
                Live Community Listings
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5B665E] dark:text-[#a6988a]">
                Antlers displays only real, verified community listings. As
                members publish items and swap events, they appear live in the{" "}
                <Link
                  href="/home"
                  className="font-semibold text-[#244B38] underline underline-offset-2 hover:text-[#315C43] dark:text-[#ecc086] dark:hover:text-[#faf6f1]"
                >
                  Discover collection
                </Link>
                .
              </p>
            </div>
          </div>
        </RevealSection>

        <footer className="mt-12 text-center text-xs text-[#737D74] dark:text-[#a6988a]">
          © {new Date().getFullYear()} Antlers — Where Everything Begins.
        </footer>
      </div>
    </section>
  );
}
