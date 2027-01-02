"use client";

import { useRef, type ReactNode } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ANTLERS_EASE } from "@/lib/motion/presets";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

export type HeroPalette =
  | "terracotta"
  | "blush"
  | "aqua"
  | "gold"
  | "lavender"
  | "sage";

const PALETTE_STYLES: Record<
  HeroPalette,
  {
    sectionBg: string;
    scrim: string;
    glowA: string;
    glowB: string;
    eyebrow: string;
    accent: string;
    rule: string;
  }
> = {
  terracotta: {
    sectionBg: "bg-[#F8F5EF] border-[#E8DFD1]",
    scrim: "from-[#FAF7F2]/54 via-[#F8F5EF]/44 to-[#F6F0E6]/74",
    glowA: "bg-[#FCEEE9]/35",
    glowB: "bg-[#FBF5E4]/35",
    eyebrow: "text-[#B85D42]",
    accent: "text-[#B85D42]",
    rule: "to-[#D47D61]/60",
  },
  blush: {
    sectionBg: "bg-[#FAF0F0] border-[#EDD1D2]",
    scrim: "from-[#FAF7F2]/52 via-[#FAF0F0]/44 to-[#F8F5EF]/74",
    glowA: "bg-[#D9A7A8]/22",
    glowB: "bg-[#FCEEE9]/35",
    eyebrow: "text-[#9C5B60]",
    accent: "text-[#9C5B60]",
    rule: "to-[#D9A7A8]/75",
  },
  aqua: {
    sectionBg: "bg-[#ECF5F6] border-[#CBE2E5]",
    scrim: "from-[#FAF7F2]/56 via-[#F4F6F4]/46 to-[#F8F5EF]/76",
    glowA: "bg-[#8EBBC0]/20",
    glowB: "bg-[#F6F0E6]/35",
    eyebrow: "text-[#356F76]",
    accent: "text-[#356F76]",
    rule: "to-[#8EBBC0]/75",
  },
  gold: {
    sectionBg: "bg-[#FBF5E4] border-[#EFE0B6]",
    scrim: "from-[#FBF7EC]/52 via-[#FBF5E4]/44 to-[#F8F5EF]/74",
    glowA: "bg-[#D8B45C]/20",
    glowB: "bg-[#FCEEE9]/35",
    eyebrow: "text-[#916D1F]",
    accent: "text-[#B85D42]",
    rule: "to-[#D8B45C]/75",
  },
  lavender: {
    sectionBg: "bg-[#F3EFF9] border-[#DDD3EE]",
    scrim: "from-[#FAF7F2]/54 via-[#F6F0EC]/44 to-[#F8F5EF]/74",
    glowA: "bg-[#B8A8D2]/20",
    glowB: "bg-[#D9A7A8]/18",
    eyebrow: "text-[#6B558E]",
    accent: "text-[#6B558E]",
    rule: "to-[#B8A8D2]/75",
  },
  sage: {
    sectionBg: "bg-[#EFF4EB] border-[#D4DFCC]",
    scrim: "from-[#FAF7F2]/54 via-[#EFF4EB]/44 to-[#F8F5EF]/74",
    glowA: "bg-[#87977A]/18",
    glowB: "bg-[#F6F0E6]/35",
    eyebrow: "text-[#435739]",
    accent: "text-[#435739]",
    rule: "to-[#87977A]/70",
  },
};

interface PublicPageHeroProps {
  eyebrow: string;
  title: string;
  accentWord?: string;
  description: string;
  imageSrc: string;
  /** Optional editorial lifestyle photograph shown in Light Mode while preserving imageSrc in Dark Mode */
  lightImageSrc?: string;
  imageAlt: string;
  palette?: HeroPalette;
  actions?: ReactNode;
}

export function PublicPageHero({
  eyebrow,
  title,
  accentWord,
  description,
  imageSrc,
  lightImageSrc,
  imageAlt,
  palette = "terracotta",
  actions,
}: PublicPageHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const p = PALETTE_STYLES[palette];

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const bgScale = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [1, 1] : [1, 1.07]
  );
  const bgY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 36]
  );

  return (
    <section
      ref={heroRef}
      className={`relative hidden min-h-[50dvh] w-full items-center justify-center overflow-hidden border-b px-4 py-20 text-center text-[#34352F] dark:border-[#faf6f1]/10 dark:bg-[#120f0d] dark:text-[#faf6f1] md:flex md:min-h-[54dvh] md:px-6 lg:px-10 ${p.sectionBg}`}
    >
      <motion.div
        style={{ scale: bgScale, y: bgY }}
        className="absolute inset-0 will-change-transform"
      >
        {lightImageSrc ? (
          <>
            <Image
              src={lightImageSrc}
              alt={imageAlt}
              fill
              priority
              sizes="(min-width: 1024px) calc(100vw - 76px), 100vw"
              className="object-cover object-center opacity-78 contrast-[1.04] saturate-[1.08] dark:hidden"
            />
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              priority
              sizes="(min-width: 1024px) calc(100vw - 76px), 100vw"
              className="hidden object-cover object-center opacity-45 dark:block"
            />
          </>
        ) : (
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            priority
            sizes="(min-width: 1024px) calc(100vw - 76px), 100vw"
            className="object-cover object-center opacity-65 contrast-[1.04] saturate-[1.06] dark:opacity-45 dark:contrast-100 dark:saturate-100"
          />
        )}
      </motion.div>

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b dark:from-[#120f0d]/75 dark:via-[#16110e]/65 dark:to-[#120f0d] ${p.scrim}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full blur-3xl dark:opacity-0 ${p.glowA}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full blur-3xl dark:opacity-0 ${p.glowB}`}
      />

      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: ANTLERS_EASE }}
        className="relative z-10 mx-auto max-w-3xl"
      >
        <div className="mx-auto mb-4 flex items-center justify-center gap-3">
          <span
            className={`h-[1px] w-10 bg-gradient-to-r from-transparent dark:to-[#d99b52]/70 ${p.rule}`}
          />
          <Image
            src={ANTLERS_MEDIA.emblemSmall}
            alt="Antlers emblem"
            width={36}
            height={36}
            priority
            className="h-8 w-auto object-contain"
          />
          <span
            className={`h-[1px] w-10 bg-gradient-to-l from-transparent dark:to-[#d99b52]/70 ${p.rule}`}
          />
        </div>

        <p
          className={`text-xs font-semibold uppercase tracking-[0.24em] dark:text-[#ecc086] ${p.eyebrow}`}
        >
          {eyebrow}
        </p>

        <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight tracking-tight text-[#34352F] dark:text-[#faf6f1] sm:text-5xl md:text-6xl">
          {title}{" "}
          {accentWord ? (
            <span className={`dark:text-[#ecc086] ${p.accent}`}>{accentWord}</span>
          ) : null}
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#63625A] dark:font-light dark:text-[#e9dfd6]/90 sm:text-base md:text-lg">
          {description}
        </p>

        {actions ? (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {actions}
          </div>
        ) : null}
      </motion.div>
    </section>
  );
}
