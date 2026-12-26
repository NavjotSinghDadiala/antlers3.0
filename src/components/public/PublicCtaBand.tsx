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
}

export function PublicCtaBand({
  eyebrow = "Join the Sharing Circle",
  heading,
  description,
  returnTo = "/dashboard",
}: PublicCtaBandProps) {
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  return (
    <section className="antlers-ivory-band px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
      <RevealSection className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-[#DCE8D8] bg-white/92 p-8 text-center shadow-[0_20px_50px_-18px_rgba(36,75,56,0.12)] backdrop-blur-sm dark:border-[#d99b52]/25 dark:bg-gradient-to-b dark:from-[#1c1511] dark:to-[#16110e] dark:shadow-2xl sm:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-[#E9F1E7]/85 blur-3xl dark:bg-[#d99b52]/10"
        />
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#687C50] dark:text-[#ecc086]">
            {eyebrow}
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#faf6f1] sm:text-4xl">
            {heading}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6] sm:text-base">
            {description}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-full bg-[#244B38] px-6 py-3 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#315C43] dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Explore Collection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            {isAuthenticated ? (
              <Link
                href={returnTo}
                className="inline-flex items-center gap-2 rounded-full border border-[#29332D]/18 bg-[#F8F8F2] px-6 py-3 text-sm font-semibold text-[#29332D] transition-colors hover:border-[#244B38]/45 hover:bg-[#E9F1E7] dark:border-[#faf6f1]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] dark:hover:border-[#d99b52] dark:hover:bg-[#d99b52]/15"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Go to Dashboard</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled={isAuthenticating}
                onClick={() => void triggerGoogleSignIn(returnTo)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#29332D]/18 bg-[#F8F8F2] px-6 py-3 text-sm font-semibold text-[#29332D] transition-colors hover:border-[#244B38]/45 hover:bg-[#E9F1E7] disabled:opacity-60 dark:border-[#faf6f1]/30 dark:bg-[#faf6f1]/[0.05] dark:text-[#faf6f1] dark:hover:border-[#d99b52] dark:hover:bg-[#d99b52]/15"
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
