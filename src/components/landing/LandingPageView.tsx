"use client";

import Image from "next/image";
import Link from "next/link";
import { Instagram, MessageCircle, Newspaper } from "lucide-react";
import { TypedText } from "@/components/landing/TypedText";
import "@/styles/landing-page.css";

const TYPED_STRINGS = [
  "Borrowing items.",
  "Lending items.",
  "Donating items.",
];

export function LandingPageView() {
  return (
    <section
      id="home"
      className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#120f0d] px-4 py-24 text-[#faf6f1]"
    >
      {/* Optimized full-bleed original Antlers 2.0 hero background */}
      <Image
        src="/assets/antlers1.jpg"
        alt="Antlers community sharing background"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* Calibrated warm charcoal scrim for crisp WCAG AA+ readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0e0b09]/75 via-[#120f0d]/72 to-[#0e0b09]/85"
      />

      <div className="relative z-10 mx-auto max-w-5xl text-center">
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

        {/* High-contrast CTA (fixes dark-text Bootstrap override bug permanently) */}
        <div className="mt-8">
          <Link
            href="/home"
            className="inline-flex items-center justify-center rounded-full border-2 border-[#faf6f1]/90 bg-[#120f0d]/45 px-7 py-3 text-sm font-semibold tracking-wide text-[#faf6f1] shadow-lg backdrop-blur-xs transition-all duration-300 hover:border-[#faf6f1] hover:bg-[#faf6f1] hover:text-[#120f0d] sm:text-base"
          >
            Where Everything Begins. Click here to Start!
          </Link>
        </div>
      </div>

      {/* Original Antlers animated scroll-down oval */}
      <div className="scroll_down">
        <Link href="/home" className="scroll" aria-label="Explore Antlers">
          <span className="scroll-box">
            <span className="scroll-dot"></span>
          </span>
        </Link>
      </div>
    </section>
  );
}
