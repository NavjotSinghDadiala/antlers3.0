"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ANTLERS_EASE,
  REDUCED_REVEAL_VARIANTS,
  REVEAL_VARIANTS,
} from "@/lib/motion/presets";

interface RevealSectionProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  id?: string;
}

export function RevealSection({
  children,
  className,
  delay = 0,
  yOffset = 18,
  id,
}: RevealSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      id={id}
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={
        prefersReducedMotion
          ? REDUCED_REVEAL_VARIANTS
          : {
              hidden: { opacity: 0, y: yOffset },
              visible: {
                ...REVEAL_VARIANTS.visible,
                transition: {
                  duration: 0.48,
                  delay,
                  ease: ANTLERS_EASE,
                },
              },
            }
      }
    >
      {children}
    </motion.div>
  );
}
