"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  Compass,
  HandHelping,
  LayoutDashboard,
  LogIn,
} from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { ANTLERS_EASE } from "@/lib/motion/presets";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

export function HomeHero({ isAuthenticated }: { isAuthenticated: boolean }) {
  const heroRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { isAuthenticating, triggerGoogleSignIn } = useAuth();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  // Subtle GPU-only depth on the hero backdrop (disabled on reduced motion)
  const bgScale = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1, 1.08]
  );
  const bgY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 44]
  );
  const cardY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, -18]
  );

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative flex min-h-[78dvh] w-full items-center justify-center overflow-hidden bg-[#120f0d] px-4 py-20 text-center text-[#faf6f1] sm:min-h-[82dvh] sm:px-6 lg:px-10"
    >
      {/* Optimized original Antlers hero backdrop with subtle scroll depth */}
      <motion.div
        style={{ scale: bgScale, y: bgY }}
        className="absolute inset-0 will-change-transform"
      >
        <Image
          src={ANTLERS_MEDIA.antlers1}
          alt="Discover Antlers community sharing"
          fill
          priority
          fetchPriority="high"
          sizes="(min-width: 1024px) calc(100vw - 76px), 100vw"
          className="object-cover object-center opacity-50"
        />
      </motion.div>

      {/* Calibrated warm charcoal vignette transitioning seamlessly into the collection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#120f0d]/70 via-[#16110e]/55 to-[#120f0d]"
      />

      {/* Editorial hero framing */}
      <motion.div
        style={{ y: cardY }}
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: ANTLERS_EASE }}
        className="relative z-10 mx-auto max-w-3xl rounded-3xl border border-[#d99b52]/22 bg-[#16110e]/78 px-6 py-11 shadow-2xl backdrop-blur-md will-change-transform sm:px-12 sm:py-14"
      >
        <div className="mx-auto mb-5 flex items-center justify-center gap-3">
          <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#d99b52]/70" />
          <Image
            src={ANTLERS_MEDIA.emblemSmall}
            alt="Antlers emblem"
            width={40}
            height={40}
            priority
            className="h-9 w-auto object-contain"
          />
          <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#d99b52]/70" />
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#ecc086]">
          Community Sharing Platform
        </p>

        <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-4xl font-bold tracking-tight text-[#faf6f1] sm:text-5xl md:text-6xl">
          Discover <span className="text-[#ecc086]">Antlers</span>
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-sm font-light leading-relaxed text-[#e9dfd6]/90 sm:text-base md:text-lg">
          Explore items shared by real community members—borrow what you need,
          lend what sits idle, and participate in trusted local swaps.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#available-items"
            className="inline-flex items-center gap-2 rounded-full bg-[#d99b52] px-6 py-3 text-sm font-semibold text-[#120f0d] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ecc086]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore Items</span>
          </a>

          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-[#faf6f1]/30 bg-[#faf6f1]/[0.06] px-6 py-3 text-sm font-semibold text-[#faf6f1] transition-colors hover:border-[#d99b52] hover:bg-[#d99b52]/15"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              <span>Go to Dashboard</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled={isAuthenticating}
              onClick={() => void triggerGoogleSignIn("/dashboard?intent=lend")}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#faf6f1]/30 bg-[#faf6f1]/[0.06] px-6 py-3 text-sm font-semibold text-[#faf6f1] transition-colors hover:border-[#d99b52] hover:bg-[#d99b52]/15 disabled:opacity-60"
            >
              {isAuthenticating ? (
                <LogIn className="h-4 w-4" aria-hidden="true" />
              ) : (
                <HandHelping className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isAuthenticating ? "Signing in..." : "Share an Item"}
              </span>
            </button>
          )}
        </div>
      </motion.div>

      {/* Restrained scroll cue */}
      <div className="hero-scroll-indicator">
        <a
          href="#available-items"
          aria-label="Scroll to available items"
          className="inline-flex flex-col items-center gap-1.5 text-xs font-medium tracking-wider text-[#e9dfd6]/85 no-underline transition-colors hover:text-[#faf6f1]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d99b52]/70 bg-[#16110e]/80 text-[#ecc086] shadow-md">
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Browse Collection</span>
        </a>
      </div>
    </section>
  );
}
