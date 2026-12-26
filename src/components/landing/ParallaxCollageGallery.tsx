"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { RevealSection } from "@/lib/motion/RevealSection";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

interface StoryFrame {
  id: string;
  index: string;
  title: string;
  caption: string;
  src: string;
  alt: string;
  depth: "slow" | "mid" | "fast";
  aspectClass: string;
  offsetClass: string;
}

/**
 * Original Antlers 2.0 photography only — zero external stock images.
 */
const ANTLERS_FRAMES: StoryFrame[] = [
  {
    id: "borrow-trust",
    index: "01",
    title: "Borrow with Trust",
    caption:
      "Access tools, instruments, and essentials shared by real community members instead of buying everything new.",
    src: ANTLERS_MEDIA.antlers3,
    alt: "Antlers community borrowing",
    depth: "slow",
    aspectClass: "aspect-[4/3]",
    offsetClass: "md:mt-0",
  },
  {
    id: "lend-purpose",
    index: "02",
    title: "Lend with Purpose",
    caption:
      "Give idle items a second life while keeping full ownership and clear handoff visibility.",
    src: ANTLERS_MEDIA.antlers4,
    alt: "Antlers community lending",
    depth: "fast",
    aspectClass: "aspect-[4/5]",
    offsetClass: "md:mt-14",
  },
  {
    id: "swap-circle",
    index: "03",
    title: "Swap Together",
    caption:
      "Join community swap events designed to spark generous exchanges and meaningful local connections.",
    src: ANTLERS_MEDIA.background2,
    alt: "Antlers community swap atmosphere",
    depth: "mid",
    aspectClass: "aspect-[4/3]",
    offsetClass: "md:-mt-6",
  },
  {
    id: "community-roots",
    index: "04",
    title: "Built for Community",
    caption:
      "Designed around warmth, accountability, and real people—never anonymous transactions.",
    src: ANTLERS_MEDIA.background1,
    alt: "Antlers warm community culture",
    depth: "slow",
    aspectClass: "aspect-[4/3]",
    offsetClass: "md:mt-10",
  },
];

export function ParallaxCollageGallery() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const ySlow = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [18, -18]
  );
  const yMid = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [32, -32]
  );
  const yFast = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [48, -48]
  );

  const depthMap = {
    slow: ySlow,
    mid: yMid,
    fast: yFast,
  };

  return (
    <section
      id="antlers-story"
      ref={sectionRef}
      aria-label="Antlers Community Photography"
      className="antlers-organic-canvas relative -mt-px overflow-hidden px-4 pb-24 pt-16 sm:px-6 lg:px-10 lg:pb-28 lg:pt-20"
    >
      {/* Subtle ambient botanical wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-[#DCE8D8]/45 blur-3xl dark:bg-[#a87947]/10"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        <RevealSection className="mx-auto max-w-2xl text-center">
          <span className="block text-xs font-semibold uppercase tracking-[0.24em] text-[#687C50] dark:text-[#ecc086]">
            The Antlers Spirit
          </span>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight text-[#29332D] dark:text-[#faf6f1] sm:text-4xl md:text-5xl">
            Shared Moments, Lasting Value
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6] sm:text-base">
            Every photograph reflects the warmth of a neighborhood that chooses
            sharing over waste.
          </p>
        </RevealSection>

        <div className="mt-12 grid grid-cols-1 gap-8 md:mt-16 md:grid-cols-2 md:gap-12">
          {ANTLERS_FRAMES.map((frame) => (
            <motion.article
              key={frame.id}
              style={{ y: depthMap[frame.depth] }}
              className={`group relative overflow-hidden rounded-2xl border border-[#E8E8DF] bg-white shadow-[0_18px_46px_-18px_rgba(36,75,56,0.14)] will-change-transform dark:border-[#faf6f1]/12 dark:bg-[#16110e] dark:shadow-2xl ${frame.offsetClass}`}
            >
              <div
                className={`relative w-full overflow-hidden ${frame.aspectClass}`}
              >
                <Image
                  src={frame.src}
                  alt={frame.alt}
                  fill
                  loading="lazy"
                  sizes="(min-width: 768px) 46vw, 94vw"
                  className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white via-white/15 to-transparent dark:from-[#120f0d] dark:via-[#120f0d]/35"
                />
              </div>

              <div className="relative z-10 -mt-10 px-6 pb-6 pt-2 sm:px-7 sm:pb-7">
                <span className="inline-block rounded-full border border-[#DCE8D8] bg-[#E9F1E7] px-3 py-0.5 text-[11px] font-semibold tracking-[0.2em] text-[#244B38] shadow-2xs dark:border-[#d99b52]/40 dark:bg-[#16110e]/90 dark:text-[#ecc086]">
                  {frame.index}
                </span>
                <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#faf6f1]">
                  {frame.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6]">
                  {frame.caption}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
