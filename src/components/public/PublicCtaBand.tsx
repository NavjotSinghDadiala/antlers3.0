"use client";

import Link from "next/link";
import { ArrowRight, Compass, LayoutDashboard, LogIn } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { RevealSection } from "@/lib/motion/RevealSection";

interface PublicCtaBandProps {
  eyebrow?: string;
  heading: string;
  description: string;
  returnTo?: string;
  bandClass?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
}

export function PublicCtaBand({
  eyebrow = "Join the Sharing Circle",
  heading,
  description,
  returnTo = "/dashboard",
  bandClass = "antlers-linen-band",
  primaryCtaLabel = "Explore Collection",
  primaryCtaHref = "/home",
}: PublicCtaBandProps) {
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  return (
    <section className={`${bandClass} px-4 py-16 sm:px-6 lg:px-10 lg:py-20`}>
      <RevealSection className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-[#F0CBBF] bg-white/92 p-8 text-center shadow-[0_24px_56px_-18px_rgba(184,93,66,0.16)] backdrop-blur-sm dark:border-[#d99b52]/25 dark:bg-gradient-to-b dark:from-[#1c1511] dark:to-[#16110e] dark:shadow-2xl sm:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#FCEEE9]/90 blur-3xl dark:bg-[#d99b52]/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-[#ECF5F6]/85 blur-3xl dark:opacity-0"
        />
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#B85D42] dark:text-[#ecc086]">
            {eyebrow}
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1] sm:text-4xl">
            {heading}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6] sm:text-base">
            {description}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={primaryCtaHref}
              className="antlers-btn-interactive inline-flex items-center gap-2 rounded-full bg-[#B85D42] px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#9F4C34] dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            {isAuthenticated ? (
              <Link
                href={returnTo}
                className="antlers-btn-outline-interactive inline-flex items-center gap-2 rounded-full border border-[#E8DFD1] bg-[#F8F5EF] px-6 py-3 text-sm font-semibold text-[#34352F] hover:border-[#D47D61] hover:bg-[#FCEEE9] hover:text-[#B85D42] dark:border-[#faf6f1]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] dark:hover:border-[#d99b52] dark:hover:bg-[#d99b52]/15"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Go to Dashboard</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn(returnTo)}
                className="antlers-btn-outline-interactive inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E8DFD1] bg-[#F8F5EF] px-6 py-3 text-sm font-semibold text-[#34352F] hover:border-[#D47D61] hover:bg-[#FCEEE9] hover:text-[#B85D42] disabled:opacity-60 dark:border-[#faf6f1]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] dark:hover:border-[#d99b52] dark:hover:bg-[#d99b52]/15"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isAuthenticating ? "Signing in..." : "Login with Google"}
                </span>
              </button>
            )}
          </div>
        </div>
      </RevealSection>
    </section>
  );
}
