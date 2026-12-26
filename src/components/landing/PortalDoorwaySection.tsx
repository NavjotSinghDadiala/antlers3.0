"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";

function ArchitecturalDoorLeaf({ side }: { side: "left" | "right" }) {
  const isLeft = side === "left";

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-[#FBF7F0] via-[#F6F0E6] to-[#EDE2D2] p-4 dark:from-[#352116] dark:via-[#281810] dark:to-[#1c100a] sm:p-8 md:p-11">
      {/* Subtle architectural vertical grain texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-30"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(184,93,66,0.04) 0px, rgba(184,93,66,0.04) 2px, transparent 2px, transparent 16px)",
        }}
      />

      {/* Soft ambient sunlit sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/55 via-transparent to-[#D47D61]/[0.08] dark:from-[#d99b52]/[0.07] dark:to-black/35"
      />

      {/* Forged terracotta-bronze / burnished-brass strap hinges */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-[16%] z-20 h-3.5 w-9 rounded-sm border border-[#B85D42]/35 bg-gradient-to-r from-[#B85D42] via-[#D47D61] to-[#D8B45C] shadow-sm dark:border-[#ecc086]/40 dark:from-[#7c562c] dark:via-[#d99b52] dark:to-[#7c562c] dark:shadow-md sm:h-4 sm:w-14 ${
          isLeft ? "left-0 rounded-l-none" : "right-0 rounded-r-none"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-[16%] z-20 h-3.5 w-9 rounded-sm border border-[#B85D42]/35 bg-gradient-to-r from-[#B85D42] via-[#D47D61] to-[#D8B45C] shadow-sm dark:border-[#ecc086]/40 dark:from-[#7c562c] dark:via-[#d99b52] dark:to-[#7c562c] dark:shadow-md sm:h-4 sm:w-14 ${
          isLeft ? "left-0 rounded-l-none" : "right-0 rounded-r-none"
        }`}
      />

      {/* Upper Coffered Architectural Panel */}
      <div className="relative z-10 flex flex-[1.08] items-center justify-center rounded-md border border-[#E8DFD1] bg-white/75 p-3 shadow-[inset_0_2px_14px_rgba(184,93,66,0.08)] dark:border-[#d99b52]/30 dark:bg-[#1a0f0a]/75 dark:shadow-[inset_0_2px_16px_rgba(0,0,0,0.65)] sm:p-6">
        <div className="flex h-full w-full items-center justify-center rounded-sm border border-[#F0CBBF]/80 bg-gradient-to-b from-[#FAF0F0]/55 to-[#F8F5EF] dark:border-[#a87947]/30 dark:from-[#2f1d13]/85 dark:to-[#22140c]/85">
          <div className="flex h-10 w-10 rotate-45 items-center justify-center border border-[#D47D61]/45 bg-[#FCEEE9] dark:border-[#d99b52]/55 dark:bg-[#d99b52]/12 sm:h-14 sm:w-14">
            <span className="h-4 w-4 border border-[#D8B45C]/65 bg-white dark:border-[#ecc086]/50 dark:bg-[#1a0f0a]/80 sm:h-6 sm:w-6" />
          </div>
        </div>
      </div>

      {/* Middle Horizontal Lock Rail */}
      <div
        aria-hidden="true"
        className="relative z-10 my-3.5 flex items-center gap-2 sm:my-5"
      >
        <span className="h-[2px] flex-1 bg-gradient-to-r from-transparent via-[#D47D61]/50 to-transparent dark:via-[#d99b52]/65" />
      </div>

      {/* Lower Coffered Architectural Panel */}
      <div className="relative z-10 flex flex-[0.86] items-center justify-center rounded-md border border-[#E8DFD1] bg-white/75 p-3 shadow-[inset_0_2px_14px_rgba(184,93,66,0.08)] dark:border-[#d99b52]/30 dark:bg-[#1a0f0a]/75 dark:shadow-[inset_0_2px_16px_rgba(0,0,0,0.65)] sm:p-6">
        <div className="h-full w-full rounded-sm border border-[#EFE0B6]/80 bg-gradient-to-b from-[#FBF5E4]/45 to-[#F6F0E6] dark:border-[#a87947]/30 dark:from-[#2c1a11]/85 dark:to-[#1f120b]/85" />
      </div>

      {/* Escutcheon & Ring Pull Handle */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 z-20 flex -translate-y-1/2 flex-col items-center ${
          isLeft ? "right-3.5 sm:right-6" : "left-3.5 sm:left-6"
        }`}
      >
        <span className="h-12 w-3 rounded-full border border-[#D8B45C]/70 bg-gradient-to-b from-[#D8B45C] via-[#D47D61] to-[#B85D42] shadow-md dark:border-[#ecc086]/70 dark:from-[#ecc086] dark:via-[#c78a42] dark:to-[#6e4a23] dark:shadow-lg sm:h-16 sm:w-3.5" />
        <span className="-mt-4 h-6 w-6 rounded-full border-2 border-[#B85D42]/80 shadow-sm dark:border-[#ecc086]/90 dark:shadow-md sm:h-7 sm:w-7" />
      </div>

      {/* Inner-Seam Highlight */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 w-[2px] bg-gradient-to-b from-transparent via-[#D47D61]/55 to-transparent dark:via-[#ecc086]/80 ${
          isLeft ? "right-0" : "left-0"
        }`}
      />
    </div>
  );
}

export function PortalDoorwaySection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  // Crisp, responsive spring so scroll never lags behind or overshoots
  const progress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.25,
  });

  // 1. Central Antlers medallion unlocks (0.04 -> 0.24) then smoothly clears before doors swing wide
  const latchRotate = useTransform(progress, [0.04, 0.24], [0, 90]);
  const latchScale = useTransform(progress, [0.04, 0.22, 0.34], [1, 1.08, 0.8]);
  const latchOpacity = useTransform(progress, [0.2, 0.32], [1, 0]);

  // 2. Warm seam glow intensifies during unlock
  const seamGlowOpacity = useTransform(
    progress,
    [0.02, 0.24, 0.56],
    [0.28, 0.95, 0]
  );

  // 3. Full-viewport double doors swing smoothly open in 3D perspective (0.20 -> 0.72)
  const leftDoorRotateY = useTransform(progress, [0.2, 0.72], [0, -88]);
  const rightDoorRotateY = useTransform(progress, [0.2, 0.72], [0, 88]);

  // 4. Surrounding architectural frame moves smoothly past the viewer (0.35 -> 0.95)
  const portalScale = useTransform(progress, [0.2, 0.96], [1, 1.22]);
  const portalOpacity = useTransform(progress, [0.74, 0.94], [1, 0]);

  // 5. Interior Antlers Photography is ALWAYS rendered and glides forward cleanly
  const interiorScale = useTransform(progress, [0.0, 1.0], [0.94, 1.05]);
  const interiorBrightnessOpacity = useTransform(
    progress,
    [0.18, 0.55],
    [0.65, 1]
  );

  // 6. Floating depth preview photographs beyond the threshold
  const leftPreviewY = useTransform(progress, [0.28, 1.0], [56, -24]);
  const rightPreviewY = useTransform(progress, [0.28, 1.0], [72, -32]);
  const previewOpacity = useTransform(progress, [0.34, 0.62], [0, 0.95]);

  // 7. Editorial threshold message rises cleanly once doors part
  const copyY = useTransform(progress, [0.32, 0.68], [24, 0]);
  const copyOpacity = useTransform(progress, [0.34, 0.6], [0, 1]);

  if (prefersReducedMotion) {
    return (
      <section
        id="portal-doorway"
        aria-label="Step Inside Antlers"
        className="relative flex min-h-[78dvh] w-full items-center justify-center overflow-hidden bg-[#F3F3E9] px-4 py-24 text-[#29332D] dark:bg-[#16110e] dark:text-[#faf6f1]"
      >
        <Image
          src={ANTLERS_MEDIA.antlers2}
          alt="Inside the Antlers community"
          fill
          loading="lazy"
          sizes="100vw"
          className="object-cover object-center opacity-25 dark:opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F3F3E9]/85 via-white/75 to-[#F8F8F2] dark:from-[#120f0d]/80 dark:via-[#16110e]/60 dark:to-[#16110e]"
        />
        <div className="relative z-10 mx-auto max-w-2xl rounded-3xl border border-[#DCE8D8] bg-white/90 p-10 text-center shadow-[0_20px_50px_-16px_rgba(36,75,56,0.16)] backdrop-blur-md dark:border-[#d99b52]/35 dark:bg-[#1a1411]/88 dark:shadow-2xl">
          <Image
            src={ANTLERS_MEDIA.emblemSmall}
            alt="Antlers Emblem"
            width={56}
            height={56}
            className="mx-auto mb-5 h-12 w-auto object-contain"
          />
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#687C50] dark:text-[#ecc086]">
            Where Everything Begins
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#29332D] dark:text-[#faf6f1] sm:text-5xl">
            Step Inside the Sharing Circle
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#5B665E] dark:text-[#e9dfd6]/90 sm:text-base">
            Borrow what you need, lend what sits idle, and swap within a
            trusted community built on generosity.
          </p>
          <div className="mt-7">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-full bg-[#244B38] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#315C43] dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
            >
              <span>Enter Antlers</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="portal-doorway"
      ref={trackRef}
      aria-label="Antlers Doorway Transition"
      className="relative h-[180vh] w-full bg-[#F3F3E9] dark:bg-[#16110e] md:h-[215vh]"
    >
      {/* Sticky full-viewport architectural stage (works reliably with html/body overflow-x: clip) */}
      <div className="sticky top-0 flex h-dvh w-full items-center justify-center overflow-hidden bg-[#F3F3E9] dark:bg-[#16110e]">
        {/* LAYER 1: Continuous Interior Antlers Photography */}
        <motion.div
          style={{ scale: interiorScale, opacity: interiorBrightnessOpacity }}
          className="absolute inset-0 will-change-transform"
        >
          <Image
            src={ANTLERS_MEDIA.antlers2}
            alt="Inside the Antlers community"
            fill
            loading="lazy"
            sizes="100vw"
            className="object-cover object-center opacity-35 dark:opacity-100"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-white/75 via-[#F8F8F2]/68 to-white/94 dark:from-[#120f0d]/65 dark:via-[#1a1411]/45 dark:to-[#16110e]/92"
          />
        </motion.div>

        {/* LAYER 2: Flanking Depth Photographs Already Emerging Beyond the Threshold (Desktop) */}
        <motion.div
          aria-hidden="true"
          style={{ y: leftPreviewY, opacity: previewOpacity }}
          className="pointer-events-none absolute left-[4%] top-[18%] z-10 hidden h-56 w-44 overflow-hidden rounded-2xl border border-white/80 bg-white p-1.5 shadow-[0_20px_40px_-14px_rgba(36,75,56,0.22)] will-change-transform dark:border-[#ecc086]/25 dark:bg-transparent dark:p-0 dark:shadow-2xl lg:block xl:h-64 xl:w-52"
        >
          <div className="relative h-full w-full overflow-hidden rounded-xl">
            <Image
              src={ANTLERS_MEDIA.antlers3}
              alt=""
              fill
              sizes="220px"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#29332D]/25 to-transparent dark:from-[#120f0d]/65" />
          </div>
        </motion.div>

        <motion.div
          aria-hidden="true"
          style={{ y: rightPreviewY, opacity: previewOpacity }}
          className="pointer-events-none absolute bottom-[14%] right-[4%] z-10 hidden h-56 w-44 overflow-hidden rounded-2xl border border-white/80 bg-white p-1.5 shadow-[0_20px_40px_-14px_rgba(36,75,56,0.22)] will-change-transform dark:border-[#ecc086]/25 dark:bg-transparent dark:p-0 dark:shadow-2xl lg:block xl:h-64 xl:w-52"
        >
          <div className="relative h-full w-full overflow-hidden rounded-xl">
            <Image
              src={ANTLERS_MEDIA.antlers4}
              alt=""
              fill
              sizes="220px"
              className="object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#29332D]/25 to-transparent dark:from-[#120f0d]/65" />
          </div>
        </motion.div>

        {/* LAYER 3: Editorial Invitation Centered Inside the Open Doorway */}
        <motion.div
          style={{ y: copyY, opacity: copyOpacity }}
          className="relative z-10 mx-auto max-w-2xl rounded-3xl border border-[#F0CBBF]/85 bg-white/86 px-6 py-9 text-center shadow-[0_24px_60px_-18px_rgba(184,93,66,0.18)] backdrop-blur-md will-change-transform dark:border-transparent dark:bg-transparent dark:px-6 dark:py-0 dark:shadow-none dark:backdrop-blur-none sm:px-10 sm:py-11"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#B85D42] dark:text-[#ecc086]">
            Where Everything Begins
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight text-[#34352F] dark:text-[#faf6f1] dark:drop-shadow-[0_4px_20px_rgba(0,0,0,0.7)] sm:text-5xl md:text-6xl">
            Step Inside the Sharing Circle
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#63625A] dark:text-[#f5efe9]/95 dark:drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] sm:text-base">
            Every shared item starts a conversation. Borrow with trust, lend
            with purpose, and keep useful things in motion.
          </p>
          <div className="mt-7">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-full bg-[#B85D42] px-7 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9F4C34] dark:border dark:border-[#ecc086]/70 dark:bg-[#d99b52] dark:text-[#120f0d] dark:shadow-xl dark:hover:bg-[#ecc086]"
            >
              <span>Explore Antlers</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </motion.div>

        {/* LAYER 4: FULL-VIEWPORT ARCHITECTURAL WALL & MONUMENTAL DOUBLE DOORS */}
        <motion.div
          style={{
            scale: portalScale,
            opacity: portalOpacity,
            perspective: "1600px",
          }}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col will-change-transform"
        >
          {/* Carved Architectural Top Lintel / Entablature */}
          <div className="relative flex h-[9dvh] w-full shrink-0 items-center justify-center border-b-2 border-[#A9BCA0]/60 bg-gradient-to-b from-[#F3F3E9] via-[#EAE3D5] to-[#E5DFD1] shadow-sm dark:border-[#d99b52]/40 dark:from-[#1a100b] dark:via-[#26170f] dark:to-[#1e120c] dark:shadow-lg sm:h-[10dvh]">
            <div className="flex items-center gap-4">
              <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[#244B38]/45 dark:to-[#d99b52]/70 sm:w-24" />
              <span className="font-[family-name:var(--font-montserrat)] text-[10px] font-semibold uppercase tracking-[0.34em] text-[#244B38] dark:text-[#ecc086]/85 sm:text-xs">
                ANTLERS
              </span>
              <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[#244B38]/45 dark:to-[#d99b52]/70 sm:w-24" />
            </div>
          </div>

          {/* Middle Band: Flanking Architectural Pilasters + Full-Scale Double Doors */}
          <div className="relative flex min-h-0 flex-1 w-full">
            {/* Left Architectural Wall Pilaster */}
            <div className="hidden h-full flex-1 border-r-2 border-[#A9BCA0]/50 bg-gradient-to-r from-[#EAE3D5] via-[#F3F3E9] to-[#F8F8F2] dark:border-[#d99b52]/35 dark:from-[#140c08] dark:via-[#22150e] dark:to-[#2c1a11] sm:block" />

            {/* Monumental Double-Door Opening */}
            <div
              className="relative flex h-full w-full max-w-[1160px] shrink-0 overflow-hidden border-x-[6px] border-[#D8D5C8] shadow-[inset_0_0_32px_rgba(36,75,56,0.12)] dark:border-[#3d2518] dark:shadow-[inset_0_0_40px_rgba(0,0,0,0.75)] sm:w-[82vw] sm:border-x-[10px]"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Warm Seam Glow */}
              <motion.div
                aria-hidden="true"
                style={{ opacity: seamGlowOpacity }}
                className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-28 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#A9BCA0]/65 to-transparent blur-md dark:via-[#ecc086]/55"
              />

              {/* Left Door Wing */}
              <motion.div
                style={{
                  rotateY: leftDoorRotateY,
                  transformOrigin: "left center",
                  backfaceVisibility: "hidden",
                }}
                className="relative z-20 h-full w-1/2 border-r border-[#D8D5C8] will-change-transform dark:border-[#120f0d]"
              >
                <ArchitecturalDoorLeaf side="left" />
              </motion.div>

              {/* Right Door Wing */}
              <motion.div
                style={{
                  rotateY: rightDoorRotateY,
                  transformOrigin: "right center",
                  backfaceVisibility: "hidden",
                }}
                className="relative z-20 h-full w-1/2 border-l border-[#D8D5C8] will-change-transform dark:border-[#120f0d]"
              >
                <ArchitecturalDoorLeaf side="right" />
              </motion.div>

              {/* Central Antlers Emblem Medallion Latch */}
              <motion.div
                style={{
                  rotate: latchRotate,
                  scale: latchScale,
                  opacity: latchOpacity,
                }}
                className="absolute left-1/2 top-1/2 z-30 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#D47D61]/80 bg-white shadow-[0_12px_36px_rgba(184,93,66,0.25)] will-change-transform dark:border-[#ecc086]/85 dark:bg-[#1a110c] dark:shadow-[0_0_36px_rgba(217,155,82,0.45)] sm:h-32 sm:w-32"
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#EFE0B6] bg-[#FCEEE9] dark:border-[#d99b52]/50 dark:bg-[#281810] sm:h-26 sm:w-26">
                  <Image
                    src={ANTLERS_MEDIA.emblemSmall}
                    alt="Antlers Medallion"
                    width={64}
                    height={64}
                    priority
                    className="h-12 w-auto object-contain sm:h-16"
                  />
                </div>
              </motion.div>
            </div>

            {/* Right Architectural Wall Pilaster */}
            <div className="hidden h-full flex-1 border-l-2 border-[#A9BCA0]/50 bg-gradient-to-l from-[#EAE3D5] via-[#F3F3E9] to-[#F8F8F2] dark:border-[#d99b52]/35 dark:from-[#140c08] dark:via-[#22150e] dark:to-[#2c1a11] sm:block" />
          </div>

          {/* Bottom Architectural Threshold Sill */}
          <div className="h-[4dvh] w-full shrink-0 border-t-2 border-[#A9BCA0]/50 bg-gradient-to-t from-[#E5DFD1] to-[#F3F3E9] dark:border-[#d99b52]/35 dark:from-[#120b08] dark:to-[#23150e]" />
        </motion.div>
      </div>
    </section>
  );
}
