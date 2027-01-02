"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { Instagram, MessageCircle, Newspaper } from "lucide-react";
import { TypedText } from "@/components/landing/TypedText";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import "@/styles/landing-page.css";

// Code-split below-the-fold cinematic sections so initial hydration & TBT stay lean
const PortalDoorwaySection = dynamic(
  () =>
    import("@/components/landing/PortalDoorwaySection").then(
      (m) => m.PortalDoorwaySection
    ),
  { ssr: true }
);
const ParallaxCollageGallery = dynamic(
  () =>
    import("@/components/landing/ParallaxCollageGallery").then(
      (m) => m.ParallaxCollageGallery
    ),
  { ssr: true }
);
const CommunityHandoffSection = dynamic(
  () =>
    import("@/components/landing/CommunityHandoffSection").then(
      (m) => m.CommunityHandoffSection
    ),
  { ssr: true }
);

const TYPED_STRINGS = [
  "Borrowing items.",
  "Lending items.",
  "Donating items.",
];

export function LandingPageView() {
  const heroRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const heroBgScale = useTransform(
    heroScroll,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1, 1.07]
  );
  const heroBgY = useTransform(
    heroScroll,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 48]
  );
  const heroContentY = useTransform(
    heroScroll,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, -24]
  );
  const heroContentOpacity = useTransform(heroScroll, [0, 0.92], [1, 0.4]);

  return (
    <div
      data-theme="dark"
      className="dark w-full bg-[#120f0d] text-[#faf6f1]"
    >
      {/* SECTION A — Editorial Sunlit Hero (Light V2) / Preserved Warm Charcoal Hero (Dark) */}
      <section
        id="home"
        ref={heroRef}
        className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#F8F5EF] px-4 py-24 text-[#34352F] dark:bg-[#120f0d] dark:text-[#faf6f1]"
      >
        {/* Light Mode V2: Sunlit Mediterranean lifestyle photography; Dark Mode: Original antlers1 */}
        <motion.div
          style={{ scale: heroBgScale, y: heroBgY }}
          className="absolute inset-0 will-change-transform"
        >
          <Image
            src={ANTLERS_MEDIA.editorialHeroSunlit}
            alt="Sunlit table of shared books, ceramics, and community items"
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-center opacity-85 contrast-[1.04] saturate-[1.08] dark:hidden"
          />
          <Image
            src={ANTLERS_MEDIA.antlers1}
            alt="Antlers community sharing background"
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            className="hidden object-cover object-center dark:block"
          />
        </motion.div>

        {/* Light Mode: Warm Cream, Blush & Terracotta sunlit veil; Dark Mode: Warm charcoal scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FBF8F3]/56 via-[#F8F5EF]/44 to-[#F6F0E6]/76 dark:from-[#0e0b09]/76 dark:via-[#120f0d]/68 dark:to-[#1a100b]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-[#FAF0F0]/35 blur-3xl dark:opacity-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-[#ECF5F6]/30 blur-3xl dark:opacity-0"
        />

        <motion.div
          style={{ y: heroContentY, opacity: heroContentOpacity }}
          className="relative z-10 mx-auto max-w-5xl text-center will-change-transform"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-[#F0CBBF] bg-white/85 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#B85D42] shadow-xs backdrop-blur-sm dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-base dark:font-light dark:normal-case dark:tracking-wide dark:text-[#e9dfd6]/90 dark:shadow-none dark:backdrop-blur-none sm:text-sm dark:sm:text-xl dark:md:text-2xl">
            Antlers — Community Sharing Platform
          </p>

          <h1 className="mt-5 min-h-[2.4em] font-[family-name:var(--font-playfair)] text-4xl font-semibold leading-[1.12] tracking-tight text-[#34352F] dark:mt-3 dark:font-sans dark:font-light dark:text-[#faf6f1] sm:min-h-[2.2em] sm:text-5xl md:text-6xl lg:text-7xl">
            A Platform for{" "}
            <span
              className="font-bold text-[#B85D42] dark:text-[#faf6f1]"
              data-elements="Borrowing items.,Lending items.,Donating items."
            >
              <TypedText
                strings={TYPED_STRINGS}
                typeSpeed={100}
                backDelay={3000}
                loop
              />
            </span>
          </h1>

          {/* Light-mode editorial colour-story pills (hidden in dark mode to preserve original dark hero) */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 dark:hidden">
            <span className="rounded-full border border-[#D4DFCC] bg-[#EFF4EB]/90 px-3 py-1 text-[11px] font-semibold text-[#435739] backdrop-blur-xs">
              Trusted Borrowing
            </span>
            <span className="rounded-full border border-[#EFE0B6] bg-[#FBF5E4]/90 px-3 py-1 text-[11px] font-semibold text-[#916D1F] backdrop-blur-xs">
              Community Swaps
            </span>
            <span className="rounded-full border border-[#DDD3EE] bg-[#F3EFF9]/90 px-3 py-1 text-[11px] font-semibold text-[#6B558E] backdrop-blur-xs">
              Mystery Box Games
            </span>
            <span className="rounded-full border border-[#EDD1D2] bg-[#FAF0F0]/90 px-3 py-1 text-[11px] font-semibold text-[#9C5B60] backdrop-blur-xs">
              Local Circle
            </span>
          </div>

          <ul className="mt-6 flex list-none items-center justify-center gap-4 p-0 sm:gap-5">
            <li>
              <a
                href="https://blog.antlers.click/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Antlers Blog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DFD1] bg-white/88 text-[#B85D42] shadow-2xs backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:border-[#D47D61] hover:bg-[#FCEEE9] dark:border-transparent dark:bg-transparent dark:text-[#faf6f1]/85 dark:shadow-none dark:hover:bg-[#faf6f1]/10 dark:hover:text-[#faf6f1]"
              >
                <Newspaper className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="mailto:dadialanavjotsingh@gmail.com"
                aria-label="WhatsApp / Contact"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DFD1] bg-white/88 text-[#356F76] shadow-2xs backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:border-[#8EBBC0] hover:bg-[#ECF5F6] dark:border-transparent dark:bg-transparent dark:text-[#faf6f1]/85 dark:shadow-none dark:hover:bg-[#faf6f1]/10 dark:hover:text-[#faf6f1]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="mailto:dadialanavjotsingh@gmail.com"
                aria-label="Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DFD1] bg-white/88 text-[#9C5B60] shadow-2xs backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:border-[#D9A7A8] hover:bg-[#FAF0F0] dark:border-transparent dark:bg-transparent dark:text-[#faf6f1]/85 dark:shadow-none dark:hover:bg-[#faf6f1]/10 dark:hover:text-[#faf6f1]"
              >
                <Instagram className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
          </ul>

          {/* High-contrast Terracotta CTA (Light) / Preserved Alabaster Outline CTA (Dark) */}
          <div className="mt-8">
            <Link
              href="/home"
              className="inline-flex items-center justify-center rounded-full border border-[#B85D42] bg-[#B85D42] px-7 py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_14px_34px_-10px_rgba(184,93,66,0.45)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9F4C34] dark:border-2 dark:border-[#faf6f1]/90 dark:bg-[#120f0d]/50 dark:py-3 dark:text-[#faf6f1] dark:shadow-lg dark:backdrop-blur-xs dark:hover:translate-y-0 dark:hover:border-[#faf6f1] dark:hover:bg-[#faf6f1] dark:hover:text-[#120f0d] sm:text-base"
            >
              Where Everything Begins. Click here to Start!
            </Link>
          </div>
        </motion.div>

        {/* Animated scroll-down oval leading into the doorway */}
        <div className="scroll_down">
          <a
            href="#portal-doorway"
            className="scroll"
            aria-label="Scroll to Antlers doorway"
          >
            <span className="scroll-box">
              <span className="scroll-dot"></span>
            </span>
          </a>
        </div>
      </section>

      {/* SECTION B — Full-Viewport Architectural Double-Door Transition */}
      <PortalDoorwaySection />

      {/* SECTION C — Layered Multi-Hue Editorial Photographic Parallax */}
      <ParallaxCollageGallery />

      {/* SECTION D — Community Handoff (Real Data Only) */}
      <CommunityHandoffSection />
    </div>
  );
}
