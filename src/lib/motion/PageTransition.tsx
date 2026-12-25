"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { ANTLERS_FAST_TRANSITION } from "@/lib/motion/presets";

/**
 * Fast, non-blocking route transition that keeps navigation feeling cohesive
 * without ever making users wait through heavy animations.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      key={pathname}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={ANTLERS_FAST_TRANSITION}
      className="min-w-0 flex-1"
    >
      {children}
    </motion.div>
  );
}
