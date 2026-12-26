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

  // Subtle GPU-only hero depth as the doorway rises seamlessly from below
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
    <div className="w-full bg-white text-[#29332D] dark:bg-[#120f0d] dark:text-[#faf6f1]">
      {/* SECTION A — Original Antlers Hero (Luminous Organic Light / Warm Charcoal Dark) */}
      <section
        id="home"
        ref={heroRef}
        className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#F8F8F2] px-4 py-24 text-[#29332D] dark:bg-[#120f0d] dark:text-[#faf6f1]"
      >
        {/* Optimized full-bleed original Antlers 2.0 hero background with subtle depth */}
        <motion.div
          style={{ scale: heroBgScale, y: heroBgY }}
          className="absolute inset-0 will-change-transform"
        >
          <Image
            src={ANTLERS_MEDIA.antlers1}
            alt="Antlers community sharing background"
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-center opacity-28 dark:opacity-100"
          />
        </motion.div>

        {/* Light mode: luminous warm-ivory & sage atmospheric wash; Dark mode: warm charcoal scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/84 via-[#F8F8F2]/76 to-[#F3F3E9] dark:from-[#0e0b09]/76 dark:via-[#120f0d]/68 dark:to-[#1a100b]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-[#DCE8D8]/60 blur-3xl dark:opacity-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-[#EAE3D5]/65 blur-3xl dark:opacity-0"
        />

        <motion.div
          style={{ y: heroContentY, opacity: heroContentOpacity }}
          className="relative z-10 mx-auto max-w-5xl text-center will-change-transform"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-[#DCE8D8] bg-white/75 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#244B38] shadow-2xs backdrop-blur-sm dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-base dark:font-light dark:normal-case dark:tracking-wide dark:text-[#e9dfd6]/90 dark:shadow-none dark:backdrop-blur-none sm:text-sm dark:sm:text-xl dark:md:text-2xl">
            Antlers — Community Sharing Platform
          </p>

          <h1 className="mt-5 min-h-[2.4em] font-[family-name:var(--font-playfair)] text-4xl font-semibold leading-[1.12] tracking-tight text-[#29332D] dark:mt-3 dark:font-sans dark:font-light dark:text-[#faf6f1] sm:min-h-[2.2em] sm:text-5xl md:text-6xl lg:text-7xl">
            A Platform for{" "}
            <span
              className="font-bold text-[#244B38] dark:text-[#faf6f1]"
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

          <ul className="mt-6 flex list-none items-center justify-center gap-4 p-0 sm:gap-5">
            <li>
              <a
                href="https://blog.antlers.click/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Antlers Blog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#29332D]/12 bg-white/80 text-[#244B38] shadow-2xs backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:border-[#244B38]/35 hover:bg-[#E9F1E7] dark:border-transparent dark:bg-transparent dark:text-[#faf6f1]/85 dark:shadow-none dark:hover:bg-[#faf6f1]/10 dark:hover:text-[#faf6f1]"
              >
                <Newspaper className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="mailto:dadialanavjotsingh@gmail.com"
                aria-label="WhatsApp / Contact"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#29332D]/12 bg-white/80 text-[#244B38] shadow-2xs backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:border-[#244B38]/35 hover:bg-[#E9F1E7] dark:border-transparent dark:bg-transparent dark:text-[#faf6f1]/85 dark:shadow-none dark:hover:bg-[#faf6f1]/10 dark:hover:text-[#faf6f1]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="mailto:dadialanavjotsingh@gmail.com"
                aria-label="Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#29332D]/12 bg-white/80 text-[#244B38] shadow-2xs backdrop-blur-sm transition-all duration-200 hover:scale-110 hover:border-[#244B38]/35 hover:bg-[#E9F1E7] dark:border-transparent dark:bg-transparent dark:text-[#faf6f1]/85 dark:shadow-none dark:hover:bg-[#faf6f1]/10 dark:hover:text-[#faf6f1]"
              >
                <Instagram className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
          </ul>

          {/* High-contrast CTA */}
          <div className="mt-8">
            <Link
              href="/home"
              className="inline-flex items-center justify-center rounded-full border border-[#244B38] bg-[#244B38] px-7 py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_14px_34px_-10px_rgba(36,75,56,0.45)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#315C43] dark:border-2 dark:border-[#faf6f1]/90 dark:bg-[#120f0d]/50 dark:py-3 dark:text-[#faf6f1] dark:shadow-lg dark:backdrop-blur-xs dark:hover:translate-y-0 dark:hover:border-[#faf6f1] dark:hover:bg-[#faf6f1] dark:hover:text-[#120f0d] sm:text-base"
            >
              Where Everything Begins. Click here to Start!
            </Link>
          </div>
        </motion.div>

        {/* Original Antlers animated scroll-down oval leading into the doorway */}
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

      {/* SECTION C — Layered Original Antlers Photographic Parallax */}
      <ParallaxCollageGallery />

      {/* SECTION D — Community Handoff (Real Data Only) */}
      <CommunityHandoffSection />
    </div>
  );
}
