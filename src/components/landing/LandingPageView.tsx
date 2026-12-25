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
import { Instagram, MessageCircle, Newspaper } from "lucide-react";
import { CommunityHandoffSection } from "@/components/landing/CommunityHandoffSection";
import { ParallaxCollageGallery } from "@/components/landing/ParallaxCollageGallery";
import { PortalDoorwaySection } from "@/components/landing/PortalDoorwaySection";
import { TypedText } from "@/components/landing/TypedText";
import { ANTLERS_EASE } from "@/lib/motion/presets";
import "@/styles/landing-page.css";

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

  // Subtle GPU-only hero depth & fade as viewer scrolls into the doorway
  const heroBgScale = useTransform(
    heroScroll,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1, 1.08]
  );
  const heroBgY = useTransform(
    heroScroll,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 56]
  );
  const heroContentY = useTransform(
    heroScroll,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, -32]
  );
  const heroContentOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.15]);

  return (
    <div className="w-full bg-[#120f0d] text-[#faf6f1]">
      {/* SECTION A — Original Antlers Hero */}
      <section
        id="home"
        ref={heroRef}
        className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#120f0d] px-4 py-24 text-[#faf6f1]"
      >
        {/* Optimized full-bleed original Antlers 2.0 hero background with subtle depth */}
        <motion.div
          style={{ scale: heroBgScale, y: heroBgY }}
          className="absolute inset-0 will-change-transform"
        >
          <Image
            src="/assets/antlers1.jpg"
            alt="Antlers community sharing background"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </motion.div>

        {/* Calibrated warm charcoal scrim for crisp WCAG AA+ readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0e0b09]/76 via-[#120f0d]/70 to-[#120f0d]"
        />

        <motion.div
          style={{ y: heroContentY, opacity: heroContentOpacity }}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: ANTLERS_EASE }}
          className="relative z-10 mx-auto max-w-5xl text-center will-change-transform"
        >
          <p className="text-base font-light tracking-wide text-[#e9dfd6]/90 sm:text-xl md:text-2xl">
            Antlers - Community Sharing Platform
          </p>

          <h1 className="mt-3 text-4xl font-light leading-[1.12] tracking-tight text-[#faf6f1] sm:text-5xl md:text-6xl lg:text-7xl">
            A Platform for{" "}
            <span
              className="font-bold text-[#faf6f1]"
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

          <ul className="mt-6 flex list-none items-center justify-center gap-5 p-0">
            <li>
              <a
                href="https://blog.antlers.click/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Antlers Blog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#faf6f1]/85 transition-all duration-200 hover:scale-110 hover:bg-[#faf6f1]/10 hover:text-[#faf6f1]"
              >
                <Newspaper className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="mailto:dadialanavjotsingh@gmail.com"
                aria-label="WhatsApp / Contact"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#faf6f1]/85 transition-all duration-200 hover:scale-110 hover:bg-[#faf6f1]/10 hover:text-[#faf6f1]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="mailto:dadialanavjotsingh@gmail.com"
                aria-label="Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#faf6f1]/85 transition-all duration-200 hover:scale-110 hover:bg-[#faf6f1]/10 hover:text-[#faf6f1]"
              >
                <Instagram className="h-5 w-5" aria-hidden="true" />
              </a>
            </li>
          </ul>

          {/* High-contrast CTA */}
          <div className="mt-8">
            <Link
              href="/home"
              className="inline-flex items-center justify-center rounded-full border-2 border-[#faf6f1]/90 bg-[#120f0d]/50 px-7 py-3 text-sm font-semibold tracking-wide text-[#faf6f1] shadow-lg backdrop-blur-xs transition-all duration-300 hover:border-[#faf6f1] hover:bg-[#faf6f1] hover:text-[#120f0d] sm:text-base"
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

      {/* SECTION B — Boundless-Inspired Architectural Double-Door Transition */}
      <PortalDoorwaySection />

      {/* SECTION C — Layered Original Antlers Photographic Parallax */}
      <ParallaxCollageGallery />

      {/* SECTION D — Community Handoff (Real Data Only) */}
      <CommunityHandoffSection />
    </div>
  );
}
