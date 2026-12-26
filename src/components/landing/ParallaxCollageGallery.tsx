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
  badgeClass: string;
  borderClass: string;
}

const ANTLERS_FRAMES: StoryFrame[] = [
  {
    id: "borrow-trust",
    index: "01 · BORROW",
    title: "Borrow with Trust",
    caption:
      "Access tools, instruments, and essentials shared by real community members instead of buying everything new.",
    src: ANTLERS_MEDIA.antlers3,
    alt: "Antlers community borrowing",
    depth: "slow",
    aspectClass: "aspect-[4/3]",
    offsetClass: "md:mt-0",
    badgeClass:
      "border-[#D4DFCC] bg-[#EFF4EB] text-[#435739] dark:border-[#d99b52]/40 dark:bg-[#16110e]/90 dark:text-[#ecc086]",
    borderClass: "border-[#D4DFCC]/80 hover:border-[#87977A] dark:border-[#faf6f1]/12",
  },
  {
    id: "lend-purpose",
    index: "02 · LEND",
    title: "Lend with Purpose",
    caption:
      "Give idle items a second life while keeping full ownership and clear handoff visibility.",
    src: ANTLERS_MEDIA.antlers4,
    alt: "Antlers community lending",
    depth: "fast",
    aspectClass: "aspect-[4/5]",
    offsetClass: "md:mt-14",
    badgeClass:
      "border-[#F0CBBF] bg-[#FCEEE9] text-[#B85D42] dark:border-[#d99b52]/40 dark:bg-[#16110e]/90 dark:text-[#ecc086]",
    borderClass: "border-[#F0CBBF]/80 hover:border-[#D47D61] dark:border-[#faf6f1]/12",
  },
  {
    id: "swap-circle",
    index: "03 · SWAP",
    title: "Swap Together",
    caption:
      "Join community swap events designed to spark generous exchanges and meaningful local connections.",
    src: ANTLERS_MEDIA.editorialSwapCelebration,
    alt: "Antlers community swap table",
    depth: "mid",
    aspectClass: "aspect-[4/3]",
    offsetClass: "md:-mt-6",
    badgeClass:
      "border-[#EFE0B6] bg-[#FBF5E4] text-[#916D1F] dark:border-[#d99b52]/40 dark:bg-[#16110e]/90 dark:text-[#ecc086]",
    borderClass: "border-[#EFE0B6]/80 hover:border-[#D8B45C] dark:border-[#faf6f1]/12",
  },
  {
    id: "community-roots",
    index: "04 · COMMUNITY",
    title: "Built for Community",
    caption:
      "Designed around warmth, accountability, and real people—never anonymous transactions.",
    src: ANTLERS_MEDIA.editorialCommunityTable,
    alt: "Antlers warm community culture",
    depth: "slow",
    aspectClass: "aspect-[4/3]",
    offsetClass: "md:mt-10",
    badgeClass:
      "border-[#EDD1D2] bg-[#FAF0F0] text-[#9C5B60] dark:border-[#d99b52]/40 dark:bg-[#16110e]/90 dark:text-[#ecc086]",
    borderClass: "border-[#EDD1D2]/80 hover:border-[#D9A7A8] dark:border-[#faf6f1]/12",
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
      className="antlers-blush-band relative -mt-px overflow-hidden px-4 pb-24 pt-16 sm:px-6 lg:px-10 lg:pb-28 lg:pt-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-[#FCEEE9]/80 blur-3xl dark:bg-[#a87947]/10"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        <RevealSection className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-[#EDD1D2] bg-white/85 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-[#9C5B60] dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-[#ecc086]">
            The Antlers Spirit
          </span>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight text-[#34352F] dark:text-[#faf6f1] sm:text-4xl md:text-5xl">
            Shared Moments, Lasting Value
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6] sm:text-base">
            Every photograph reflects the warmth of a neighborhood that chooses
            sharing over waste.
          </p>
        </RevealSection>

        <div className="mt-12 grid grid-cols-1 gap-8 md:mt-16 md:grid-cols-2 md:gap-12">
          {ANTLERS_FRAMES.map((frame) => (
            <motion.article
              key={frame.id}
              style={{ y: depthMap[frame.depth] }}
              className={`group relative overflow-hidden rounded-2xl border bg-white shadow-[0_18px_46px_-18px_rgba(184,93,66,0.14)] transition-colors will-change-transform dark:bg-[#16110e] dark:shadow-2xl ${frame.borderClass} ${frame.offsetClass}`}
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
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white via-white/10 to-transparent dark:from-[#120f0d] dark:via-[#120f0d]/35"
                />
              </div>

              <div className="relative z-10 -mt-10 px-6 pb-6 pt-2 sm:px-7 sm:pb-7">
                <span
                  className={`inline-block rounded-full border px-3 py-0.5 text-[11px] font-semibold tracking-[0.16em] shadow-2xs ${frame.badgeClass}`}
                >
                  {frame.index}
                </span>
                <h3 className="mt-3 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1]">
                  {frame.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6]">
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
