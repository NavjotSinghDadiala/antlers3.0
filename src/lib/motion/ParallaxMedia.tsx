"use client";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

interface ParallaxMediaProps {
  children: ReactNode;
  className?: string;
  /** Subtle vertical travel in px (kept conservative to avoid motion sickness & clipping) */
  distance?: number;
}

/**
 * Scroll-linked GPU transform wrapper (translateY only).
 * Automatically becomes a static container when prefers-reduced-motion is enabled.
 */
export function ParallaxMedia({
  children,
  className,
  distance = 28,
}: ParallaxMediaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-distance, distance]
  );

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}
