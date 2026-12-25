"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Box,
  ChevronDown,
  HandHelping,
  HelpCircle,
  Info,
  LayoutDashboard,
  RefreshCw,
  Users,
} from "lucide-react";

export function HomeHero({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section
      id="hero"
      className="relative flex min-h-[88dvh] w-full items-center justify-center overflow-hidden bg-[#120f0d] px-4 py-20 text-center text-[#faf6f1]"
    >
      {/* Optimized original Antlers hero image */}
      <Image
        src="/assets/antlers1.jpg"
        alt="Discover Antlers community sharing"
        fill
        priority
        sizes="(min-width: 1024px) calc(100vw - 248px), 100vw"
        className="object-cover object-center opacity-45"
      />

      {/* Subtle warm vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#120f0d]/60 via-[#120f0d]/55 to-[#120f0d]/85"
      />

      {/* Restrained floating community icon tiles (pure CSS keyframes, reduced-motion safe) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden overflow-hidden md:block"
      >
        <div className="coffee-bean coffee-bean-1">
          <HandHelping className="h-9 w-9 text-[#faf6f1]/60" />
        </div>
        <div className="coffee-bean coffee-bean-2">
          <Box className="h-10 w-10 text-[#faf6f1]/60" />
        </div>
        <div className="coffee-bean coffee-bean-3">
          <RefreshCw className="h-8 w-8 text-[#faf6f1]/60" />
        </div>
        <div className="coffee-bean coffee-bean-4">
          <Users className="h-9 w-9 text-[#faf6f1]/60" />
        </div>
      </div>

      {/* Hero content card */}
      <div className="relative z-10 mx-auto max-w-3xl rounded-3xl border border-[#faf6f1]/15 bg-[#16110e]/72 px-6 py-12 shadow-2xl backdrop-blur-md sm:px-12 sm:py-14">
        <h1 className="font-[family-name:var(--font-playfair)] text-4xl font-bold tracking-tight text-[#faf6f1] sm:text-5xl md:text-6xl">
          Discover <span className="text-[#ecc086]">Antlers</span>
        </h1>
        <p className="mt-4 text-base font-light text-[#e9dfd6]/90 sm:text-xl">
          The community driven sharing platform
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full bg-[#d99b52] px-6 py-3 text-sm font-semibold text-[#120f0d] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ecc086]"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              <span>Go to Dashboard</span>
            </Link>
          ) : null}

          <a
            href="#available-items"
            className="inline-flex items-center gap-2 rounded-full border-2 border-[#faf6f1]/65 bg-transparent px-6 py-2.5 text-sm font-semibold text-[#faf6f1] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#faf6f1] hover:bg-[#faf6f1]/12"
          >
            <Info className="h-4 w-4" aria-hidden="true" />
            <span>What We Offer</span>
          </a>
          <a
            href="#available-items"
            className="inline-flex items-center gap-2 rounded-full border-2 border-[#faf6f1]/65 bg-transparent px-6 py-2.5 text-sm font-semibold text-[#faf6f1] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#faf6f1] hover:bg-[#faf6f1]/12"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>How It Works</span>
          </a>
        </div>
      </div>

      {/* Explore items scroll cue */}
      <div className="hero-scroll-indicator">
        <a
          href="#available-items"
          className="inline-flex flex-col items-center gap-1.5 text-sm font-medium text-[#faf6f1]/90 no-underline transition-opacity hover:opacity-100"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#d99b52] bg-[#16110e]/80 text-[#ecc086] shadow-[0_0_15px_rgba(217,155,82,0.35)]">
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>Explore Items</span>
        </a>
      </div>
    </section>
  );
}
