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
    <section className="bg-[#120f0d] px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
      <RevealSection className="mx-auto max-w-5xl rounded-3xl border border-[#d99b52]/25 bg-gradient-to-b from-[#1c1511] to-[#16110e] p-8 text-center shadow-2xl sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#ecc086]">
          {eyebrow}
        </p>
        <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#faf6f1] sm:text-4xl">
          {heading}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#cfc3b6] sm:text-base">
          {description}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/home"
            className="inline-flex items-center gap-2 rounded-full bg-[#d99b52] px-6 py-3 text-sm font-semibold text-[#120f0d] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ecc086]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore Collection</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          {isAuthenticated ? (
            <Link
              href={returnTo}
              className="inline-flex items-center gap-2 rounded-full border border-[#faf6f1]/30 bg-[#faf6f1]/[0.05] px-6 py-3 text-sm font-semibold text-[#faf6f1] transition-colors hover:border-[#d99b52] hover:bg-[#d99b52]/15"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              <span>Go to Dashboard</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled={isAuthenticating}
              onClick={() => void triggerGoogleSignIn(returnTo)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#faf6f1]/30 bg-[#faf6f1]/[0.05] px-6 py-3 text-sm font-semibold text-[#faf6f1] transition-colors hover:border-[#d99b52] hover:bg-[#d99b52]/15 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>
                {isAuthenticating ? "Signing in..." : "Login with Google"}
              </span>
            </button>
          )}
        </div>
      </RevealSection>
    </section>
  );
}
