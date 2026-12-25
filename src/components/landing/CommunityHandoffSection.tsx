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
      className="relative overflow-hidden bg-[#120f0d] px-4 py-24 text-[#faf6f1] sm:px-6 lg:px-10 lg:py-28"
    >
      {/* Original Antlers footer atmosphere */}
      <Image
        src={ANTLERS_MEDIA.footer}
        alt="Antlers community horizon"
        fill
        loading="lazy"
        sizes="100vw"
        className="object-cover object-center opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#120f0d] via-[#1a1411]/75 to-[#120f0d]"
      />

      <div className="relative z-10 mx-auto max-w-4xl">
        <RevealSection className="rounded-3xl border border-[#d99b52]/25 bg-[#16110e]/88 p-8 text-center shadow-2xl backdrop-blur-md sm:p-12">
          <Image
            src={ANTLERS_MEDIA.logoSmall}
            alt="Antlers Logo"
            width={64}
            height={64}
            loading="lazy"
            className="mx-auto h-14 w-auto object-contain"
          />

          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.24em] text-[#ecc086]">
            Community Sharing Platform
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight text-[#faf6f1] sm:text-4xl md:text-5xl">
            Ready to Explore Antlers?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#cfc3b6] sm:text-base">
            Browse the collection freely without an account, or sign in with
            Google whenever you are ready to borrow, lend, or join a swap.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-full bg-[#d99b52] px-7 py-3 text-sm font-semibold text-[#120f0d] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ecc086]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Explore Collection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-[#faf6f1]/30 bg-[#faf6f1]/[0.05] px-7 py-3 text-sm font-semibold text-[#faf6f1] transition-colors hover:border-[#d99b52] hover:bg-[#d99b52]/15"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Go to Dashboard</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn("/home")}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#faf6f1]/30 bg-[#faf6f1]/[0.05] px-7 py-3 text-sm font-semibold text-[#faf6f1] transition-colors hover:border-[#d99b52] hover:bg-[#d99b52]/15 disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isAuthenticating ? "Signing in..." : "Login with Google"}
                </span>
              </button>
            )}
          </div>

          {/* Honest real-data community status card (zero fabricated listings/metrics) */}
          <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-[#faf6f1]/10 bg-[#120f0d]/75 p-5 text-left sm:flex sm:items-center sm:gap-4">
            <span className="mb-3 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d99b52]/30 bg-[#d99b52]/12 text-[#ecc086] sm:mb-0">
              <PackageOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#faf6f1]">
                Live Community Listings
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#a6988a]">
                Antlers displays only real, verified community listings. As
                members publish items and swap events, they appear live in the{" "}
                <Link
                  href="/home"
                  className="font-semibold text-[#ecc086] underline underline-offset-2 hover:text-[#faf6f1]"
                >
                  Discover collection
                </Link>
                .
              </p>
            </div>
          </div>
        </RevealSection>

        <footer className="mt-12 text-center text-xs text-[#a6988a]">
          © {new Date().getFullYear()} Antlers — Where Everything Begins.
        </footer>
      </div>
    </section>
  );
}
