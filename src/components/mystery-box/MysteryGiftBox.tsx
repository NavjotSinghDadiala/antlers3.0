"use client";

import { motion, useReducedMotion } from "framer-motion";

interface MysteryGiftBoxProps {
  /** Compact variant for cards/spotlight; hero for centerpiece; reveal for interactive unboxing */
  size?: "sm" | "md" | "lg";
  /** When true, lifts the lid with a golden light burst (used on Reveal screen) */
  opened?: boolean;
  onClick?: () => void;
  interactive?: boolean;
}

const SPARKLES = [
  { top: "6%", left: "12%", delay: 0, size: 7 },
  { top: "14%", right: "10%", delay: 0.6, size: 9 },
  { top: "48%", left: "4%", delay: 1.1, size: 6 },
  { top: "54%", right: "6%", delay: 0.3, size: 8 },
  { bottom: "12%", left: "18%", delay: 0.9, size: 5 },
  { bottom: "16%", right: "18%", delay: 1.4, size: 7 },
];

export function MysteryGiftBox({
  size = "lg",
  opened = false,
  onClick,
  interactive = false,
}: MysteryGiftBoxProps) {
  const prefersReducedMotion = useReducedMotion();

  const dim =
    size === "sm"
      ? "h-36 w-36"
      : size === "md"
        ? "h-52 w-52 sm:h-60 sm:w-60"
        : "h-60 w-60 sm:h-72 sm:w-72";

  const boxBase =
    size === "sm"
      ? "h-20 w-24"
      : size === "md"
        ? "h-28 w-36 sm:h-32 sm:w-40"
        : "h-32 w-40 sm:h-40 sm:w-52";

  const lidSize =
    size === "sm"
      ? "h-7 w-28"
      : size === "md"
        ? "h-9 w-40 sm:h-10 sm:w-44"
        : "h-10 w-44 sm:h-12 sm:w-56";

  const Wrapper = interactive ? "button" : "div";

  return (
    <Wrapper
      {...(interactive
        ? {
            type: "button" as const,
            onClick,
            "aria-label": opened
              ? "Mystery Box opened"
              : "Tap to open your Mystery Box",
          }
        : {})}
      className={`relative mx-auto flex ${dim} select-none items-center justify-center ${
        interactive ? "cursor-pointer focus:outline-none" : ""
      }`}
    >
      {/* Warm Champagne-Gold Ambient Halo */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: opened ? [1, 1.32, 1.2] : [1, 1.08, 1],
                opacity: opened ? [0.55, 0.95, 0.7] : [0.45, 0.68, 0.45],
              }
        }
        transition={{
          duration: opened ? 1.1 : 4.2,
          repeat: opened ? 0 : Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute inset-2 rounded-full bg-[radial-gradient(circle,rgba(232,197,116,0.45)_0%,rgba(168,36,59,0.24)_45%,transparent_72%)] blur-2xl"
      />

      {/* Floating Stardust Sparkles */}
      {SPARKLES.map((s, idx) => (
        <motion.span
          key={idx}
          aria-hidden="true"
          style={{
            top: s.top,
            bottom: s.bottom,
            left: s.left,
            right: s.right,
            width: s.size,
            height: s.size,
          }}
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  opacity: [0.2, 1, 0.2],
                  scale: [0.7, 1.25, 0.7],
                  y: [0, -8, 0],
                }
          }
          transition={{
            duration: 2.8 + idx * 0.25,
            delay: s.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="pointer-events-none absolute rounded-full bg-[#f5dfb0] shadow-[0_0_12px_rgba(245,223,176,0.9)]"
        />
      ))}

      {/* Sculpted Velvet & Champagne-Gold Gift Box */}
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : opened
              ? { y: 4 }
              : { y: [0, -10, 0] }
        }
        transition={{
          duration: 4.4,
          repeat: opened ? 0 : Infinity,
          ease: "easeInOut",
        }}
        whileHover={
          interactive && !opened && !prefersReducedMotion
            ? { scale: 1.04, rotate: [-0.8, 0.8, 0] }
            : undefined
        }
        className="relative flex flex-col items-center"
      >
        {/* Golden Light Beam Emerging When Opened */}
        {opened ? (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scaleY: 0.2 }}
            animate={{ opacity: 0.9, scaleY: 1 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="pointer-events-none absolute -top-12 z-10 h-28 w-40 origin-bottom bg-gradient-to-t from-[#f5dfb0]/80 via-[#e8c574]/35 to-transparent blur-md"
          />
        ) : null}

        {/* Box Lid + Silk Ribbon Bow */}
        <motion.div
          animate={
            opened
              ? {
                  y: prefersReducedMotion ? -26 : -44,
                  rotate: prefersReducedMotion ? -6 : -14,
                  x: prefersReducedMotion ? -8 : -16,
                }
              : { y: 0, rotate: 0, x: 0 }
          }
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 flex flex-col items-center"
        >
          {/* Twin Silk Bow Loops */}
          <div className="relative -mb-2 flex items-end justify-center gap-0.5">
            <span className="h-7 w-9 -rotate-24 rounded-full border-[3px] border-[#f5dfb0] bg-gradient-to-br from-[#e8c574]/80 to-[#b5873a]/60 shadow-md sm:h-8 sm:w-11" />
            <span className="z-10 -mx-2 h-4 w-4 rounded-full border border-[#fdf8f0]/70 bg-gradient-to-br from-[#f5dfb0] to-[#b5873a] shadow-sm" />
            <span className="h-7 w-9 rotate-24 rounded-full border-[3px] border-[#f5dfb0] bg-gradient-to-bl from-[#e8c574]/80 to-[#b5873a]/60 shadow-md sm:h-8 sm:w-11" />
          </div>

          {/* Velvet Lid */}
          <div
            className={`relative ${lidSize} overflow-hidden rounded-xl border border-[#f5dfb0]/40 bg-gradient-to-b from-[#9c1f36] via-[#751629] to-[#4f0e1c] shadow-[0_12px_28px_rgba(0,0,0,0.55)]`}
          >
            {/* Vertical Champagne Gold Ribbon */}
            <div className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-gradient-to-r from-[#c49746] via-[#f5dfb0] to-[#c49746] shadow-inner sm:w-7" />
            <div className="absolute inset-x-0 top-0 h-1 bg-white/20" />
          </div>
        </motion.div>

        {/* Velvet Base Box */}
        <div
          className={`relative z-10 -mt-1 ${boxBase} overflow-hidden rounded-b-2xl border border-t-0 border-[#f5dfb0]/30 bg-gradient-to-b from-[#691325] via-[#4a0e1d] to-[#2b0915] shadow-[0_24px_48px_rgba(0,0,0,0.65)]`}
        >
          {/* Subtle diagonal festive sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg, rgba(245,223,176,0.22) 0px, rgba(245,223,176,0.22) 1px, transparent 1px, transparent 14px)",
            }}
          />
          {/* Crossed Champagne Gold Ribbons */}
          <div className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-gradient-to-r from-[#b8893a] via-[#f5dfb0] to-[#b8893a] sm:w-7" />
          <div className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 bg-gradient-to-b from-[#f5dfb0]/90 via-[#d4a550] to-[#a1742c] opacity-90 sm:h-5" />
          {/* Wax Seal Crest */}
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#fdf8f0]/80 bg-gradient-to-br from-[#a8243b] to-[#591120] font-[family-name:var(--font-playfair)] text-sm font-bold text-[#f5dfb0] shadow-lg">
            A
          </div>
        </div>
      </motion.div>
    </Wrapper>
  );
}
