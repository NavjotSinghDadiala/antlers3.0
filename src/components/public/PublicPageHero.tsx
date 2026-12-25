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

interface PublicPageHeroProps {
  eyebrow: string;
  title: string;
  accentWord?: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  actions?: ReactNode;
}

export function PublicPageHero({
  eyebrow,
  title,
  accentWord,
  description,
  imageSrc,
  imageAlt,
  actions,
}: PublicPageHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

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
      className="relative flex min-h-[52dvh] w-full items-center justify-center overflow-hidden bg-[#120f0d] px-4 py-20 text-center text-[#faf6f1] sm:min-h-[56dvh] sm:px-6 lg:px-10"
    >
      <motion.div
        style={{ scale: bgScale, y: bgY }}
        className="absolute inset-0 will-change-transform"
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="(min-width: 1024px) calc(100vw - 76px), 100vw"
          className="object-cover object-center opacity-45"
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#120f0d]/75 via-[#16110e]/65 to-[#120f0d]"
      />

      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: ANTLERS_EASE }}
        className="relative z-10 mx-auto max-w-3xl"
      >
        <div className="mx-auto mb-4 flex items-center justify-center gap-3">
          <span className="h-[1px] w-10 bg-gradient-to-r from-transparent to-[#d99b52]/70" />
          <Image
            src={ANTLERS_MEDIA.emblemSmall}
            alt="Antlers emblem"
            width={36}
            height={36}
            priority
            className="h-8 w-auto object-contain"
          />
          <span className="h-[1px] w-10 bg-gradient-to-l from-transparent to-[#d99b52]/70" />
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#ecc086]">
          {eyebrow}
        </p>

        <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight tracking-tight text-[#faf6f1] sm:text-5xl md:text-6xl">
          {title}{" "}
          {accentWord ? (
            <span className="text-[#ecc086]">{accentWord}</span>
          ) : null}
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm font-light leading-relaxed text-[#e9dfd6]/90 sm:text-base md:text-lg">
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
