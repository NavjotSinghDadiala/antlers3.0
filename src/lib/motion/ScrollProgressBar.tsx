"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

/**
 * Thin warm-amber reading/scroll progress bar pinned to the top of the viewport.
 * Uses GPU scaleX transform only (zero layout recalculation).
 */
export function ScrollProgressBar() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] bg-gradient-to-r from-[#D47D61] via-[#D8B45C] to-[#8EBBC0] dark:from-[#a87947] dark:via-[#d99b52] dark:to-[#ecc086]"
    />
  );
}
