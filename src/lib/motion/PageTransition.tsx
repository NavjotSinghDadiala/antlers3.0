"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { ANTLERS_FAST_TRANSITION } from "@/lib/motion/presets";

/**
 * Fast, non-blocking route transition using opacity ONLY (never transform)
 * so descendant `position: sticky` scroll stages always stick reliably.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      key={pathname}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0.92 }}
      animate={{ opacity: 1 }}
      transition={ANTLERS_FAST_TRANSITION}
      className="min-w-0 flex-1"
    >
      {children}
    </motion.div>
  );
}
