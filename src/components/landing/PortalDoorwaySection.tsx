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

function DoorLeafDetails({ side }: { side: "left" | "right" }) {
  const isLeft = side === "left";

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-[#2f1d14] via-[#25160f] to-[#1c100b] p-4 sm:p-7 md:p-9">
      {/* Subtle vertical timber grain sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(250,246,241,0.03) 0px, rgba(250,246,241,0.03) 2px, transparent 2px, transparent 14px)",
        }}
      />

      {/* Forged brass strap hinges along outer edge */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-[18%] h-3 w-7 rounded-sm bg-gradient-to-r from-[#8f6638] via-[#d99b52] to-[#8f6638] opacity-80 sm:w-10 ${
          isLeft ? "left-0 rounded-l-none" : "right-0 rounded-r-none"
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-[18%] h-3 w-7 rounded-sm bg-gradient-to-r from-[#8f6638] via-[#d99b52] to-[#8f6638] opacity-80 sm:w-10 ${
          isLeft ? "left-0 rounded-l-none" : "right-0 rounded-r-none"
        }`}
      />

      {/* Upper Coffered Panel */}
      <div className="relative z-10 flex flex-1 items-center justify-center rounded-lg border border-[#d99b52]/25 bg-[#1a0f0a]/65 p-3 shadow-inner sm:p-5">
        <div className="flex h-full w-full items-center justify-center rounded border border-[#a87947]/25 bg-[#291810]/70">
          <span
            aria-hidden="true"
            className="h-5 w-5 rotate-45 border border-[#d99b52]/50 bg-[#d99b52]/15 sm:h-7 sm:w-7"
          />
        </div>
      </div>

      {/* Middle Horizontal Brass Rail */}
      <div
        aria-hidden="true"
        className="relative z-10 my-3 h-[2px] w-full bg-gradient-to-r from-transparent via-[#d99b52]/55 to-transparent sm:my-4"
      />

      {/* Lower Coffered Panel */}
      <div className="relative z-10 flex flex-[0.82] items-center justify-center rounded-lg border border-[#d99b52]/25 bg-[#1a0f0a]/65 p-3 shadow-inner sm:p-5">
        <div className="h-full w-full rounded border border-[#a87947]/25 bg-[#291810]/70" />
      </div>

      {/* Burnished Brass Ring Pull near center meeting stile */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 z-20 flex -translate-y-1/2 flex-col items-center ${
          isLeft ? "right-3 sm:right-5" : "left-3 sm:left-5"
        }`}
      >
        <span className="h-10 w-2.5 rounded-full border border-[#ecc086]/60 bg-gradient-to-b from-[#d99b52] to-[#7c552c] shadow-md sm:h-14 sm:w-3" />
        <span className="-mt-3 h-5 w-5 rounded-full border-2 border-[#ecc086]/80 shadow-sm sm:h-6 sm:w-6" />
      </div>

      {/* Warm inner-seam amber light line */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 w-[2px] bg-gradient-to-b from-transparent via-[#ecc086]/65 to-transparent ${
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

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 30,
    mass: 0.3,
  });

  // 1. Central Antlers emblem unlocks (0.06 -> 0.28) then fades out as wings part
  const latchRotate = useTransform(smoothProgress, [0.06, 0.28], [0, 90]);
  const latchScale = useTransform(smoothProgress, [0.06, 0.28, 0.36], [1, 1.08, 0.85]);
  const latchOpacity = useTransform(smoothProgress, [0.22, 0.35], [1, 0]);

  // 2. Seam warm light intensifies right before doors swing open
  const seamGlowOpacity = useTransform(
    smoothProgress,
    [0.08, 0.28, 0.58],
    [0.18, 0.85, 0]
  );

  // 3. Double walnut doors swing open cleanly in 3D perspective (0.24 -> 0.72)
  const leftDoorRotateY = useTransform(smoothProgress, [0.24, 0.72], [0, -86]);
  const rightDoorRotateY = useTransform(smoothProgress, [0.24, 0.72], [0, 86]);

  // 4. Outer architectural frame gently moves past the viewer (0.64 -> 0.92)
  const frameScale = useTransform(smoothProgress, [0.24, 0.9], [1, 1.16]);
  const frameOpacity = useTransform(smoothProgress, [0.68, 0.92], [1, 0]);

  // 5. Interior Antlers world emerges from behind the doors
  const interiorScale = useTransform(smoothProgress, [0.2, 0.85], [0.92, 1.04]);
  const interiorOpacity = useTransform(smoothProgress, [0.22, 0.56], [0.22, 1]);
  const copyY = useTransform(smoothProgress, [0.38, 0.72], [28, 0]);
  const copyOpacity = useTransform(smoothProgress, [0.4, 0.68], [0, 1]);

  // Reduced-motion fallback: static open doorway showcase, zero scroll-pinning
  if (prefersReducedMotion) {
    return (
      <section
        id="portal-doorway"
        aria-label="Step Inside Antlers"
        className="relative flex min-h-[75dvh] w-full items-center justify-center overflow-hidden bg-[#120f0d] px-4 py-24 text-[#faf6f1]"
      >
        <Image
          src="/assets/antlers2.jpg"
          alt="Antlers community sharing atmosphere"
          fill
          sizes="100vw"
          className="object-cover object-center opacity-40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#120f0d]/85 via-[#120f0d]/65 to-[#120f0d]/90"
        />
        <div className="relative z-10 mx-auto max-w-2xl rounded-3xl border border-[#d99b52]/30 bg-[#1a1411]/85 p-10 text-center shadow-2xl">
          <Image
            src="/assets/Antlers.png"
            alt="Antlers Emblem"
            width={56}
            height={56}
            className="mx-auto mb-5 h-12 w-auto object-contain"
          />
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#ecc086]">
            Where Everything Begins
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#faf6f1] sm:text-5xl">
            Step Inside the Sharing Circle
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#e9dfd6]/90 sm:text-base">
            Borrow what you need, lend what sits idle, and swap within a
            trusted community built on generosity.
          </p>
          <div className="mt-7">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-full bg-[#d99b52] px-7 py-3 text-sm font-semibold text-[#120f0d] transition-colors hover:bg-[#ecc086]"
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
      className="relative h-[185vh] w-full bg-[#120f0d] md:h-[235vh]"
    >
      {/* Sticky full-viewport cinematic doorway stage */}
      <div className="sticky top-0 flex h-dvh w-full items-center justify-center overflow-hidden bg-[#120f0d]">
        {/* Layer 1: Revealed Antlers Interior Photography */}
        <motion.div
          style={{ scale: interiorScale, opacity: interiorOpacity }}
          className="absolute inset-0 will-change-transform"
        >
          <Image
            src="/assets/antlers2.jpg"
            alt="Inside the Antlers community"
            fill
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#120f0d]/70 via-[#1a1411]/55 to-[#120f0d]/85"
          />
        </motion.div>

        {/* Layer 2: Editorial Invitation Emerging Through the Open Threshold */}
        <motion.div
          style={{ y: copyY, opacity: copyOpacity }}
          className="relative z-10 mx-auto max-w-2xl px-6 text-center will-change-transform"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#ecc086]">
            Where Everything Begins
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold leading-tight text-[#faf6f1] drop-shadow-[0_4px_20px_rgba(0,0,0,0.65)] sm:text-5xl md:text-6xl">
            Step Inside the Sharing Circle
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#f5efe9]/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] sm:text-base">
            Every shared item starts a conversation. Borrow with trust, lend
            with purpose, and keep useful things in motion.
          </p>
          <div className="mt-7">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-full border border-[#ecc086]/60 bg-[#d99b52] px-7 py-3 text-sm font-semibold text-[#120f0d] shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ecc086]"
            >
              <span>Explore Antlers</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </motion.div>

        {/* Layer 3: Architectural Walnut Double Doors with 3D Perspective */}
        <motion.div
          style={{
            scale: frameScale,
            opacity: frameOpacity,
            perspective: "1400px",
          }}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-8 md:p-12 will-change-transform"
        >
          {/* Architectural Outer Jambs & Lintel */}
          <div
            className="relative flex h-[76dvh] w-full max-w-4xl overflow-hidden rounded-t-2xl border-[10px] border-[#3b2417] bg-transparent shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:h-[82dvh] sm:border-[14px]"
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Subtle Inner Burnished Brass Frame Trim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 rounded-t-md border border-[#d99b52]/40"
            />

            {/* Warm Golden Seam Glow */}
            <motion.div
              aria-hidden="true"
              style={{ opacity: seamGlowOpacity }}
              className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-24 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#ecc086]/45 to-transparent blur-md"
            />

            {/* Left Walnut Door Wing */}
            <motion.div
              style={{
                rotateY: leftDoorRotateY,
                transformOrigin: "left center",
                backfaceVisibility: "hidden",
              }}
              className="relative z-20 h-full w-1/2 border-r border-[#120f0d] will-change-transform"
            >
              <DoorLeafDetails side="left" />
            </motion.div>

            {/* Right Walnut Door Wing */}
            <motion.div
              style={{
                rotateY: rightDoorRotateY,
                transformOrigin: "right center",
                backfaceVisibility: "hidden",
              }}
              className="relative z-20 h-full w-1/2 border-l border-[#120f0d] will-change-transform"
            >
              <DoorLeafDetails side="right" />
            </motion.div>

            {/* Central Antlers Emblem Medallion Latch */}
            <motion.div
              style={{
                rotate: latchRotate,
                scale: latchScale,
                opacity: latchOpacity,
              }}
              className="absolute left-1/2 top-1/2 z-30 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#ecc086]/80 bg-[#1a110c] shadow-[0_0_32px_rgba(217,155,82,0.4)] will-change-transform sm:h-28 sm:w-28"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#d99b52]/45 bg-[#261810] sm:h-24 sm:w-24">
                <Image
                  src="/assets/Antlers.png"
                  alt="Antlers Medallion"
                  width={54}
                  height={54}
                  className="h-12 w-auto object-contain sm:h-14"
                />
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
