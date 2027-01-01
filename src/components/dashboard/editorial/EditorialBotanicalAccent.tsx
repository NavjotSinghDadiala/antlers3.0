"use client";

import { motion, useReducedMotion } from "framer-motion";

interface EditorialBotanicalAccentProps {
  className?: string;
}

/**
 * Lightweight inline SVG autumn botanical sprig framing editorial headers and cards.
 * Uses a single gentle entrance settle rather than continuous infinite animation
 * so mobile GPUs and batteries remain idle at rest.
 */
export function EditorialBotanicalAccent({
  className = "",
}: EditorialBotanicalAccentProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 220 140"
      fill="none"
      initial={prefersReducedMotion ? false : { opacity: 0, rotate: -2 }}
      animate={{ opacity: 1, rotate: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Main graceful stem */}
      <path
        d="M215 8C178 36 142 62 96 86C62 104 34 114 10 124"
        stroke="#8C5A34"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Leaf 1 — Burnt Amber */}
      <path
        d="M174 34C162 14 138 14 130 34C144 44 162 44 174 34Z"
        fill="#C08045"
        opacity="0.72"
      />
      {/* Leaf 2 — Warm Terracotta */}
      <path
        d="M148 56C166 56 182 72 178 90C160 88 148 74 148 56Z"
        fill="#A6543A"
        opacity="0.65"
      />
      {/* Leaf 3 — Honey Caramel */}
      <path
        d="M118 72C104 52 80 54 72 72C88 82 106 82 118 72Z"
        fill="#D6A066"
        opacity="0.78"
      />
      {/* Leaf 4 — Muted Olive */}
      <path
        d="M84 92C98 94 112 108 106 126C90 122 80 108 84 92Z"
        fill="#6D7A56"
        opacity="0.58"
      />
      {/* Leaf 5 — Small amber tip */}
      <path
        d="M52 106C40 92 22 94 16 108C28 116 42 116 52 106Z"
        fill="#C08045"
        opacity="0.62"
      />
      {/* Decorative autumn berries / seeds */}
      <circle cx="188" cy="54" r="3.5" fill="#C08045" opacity="0.65" />
      <circle cx="132" cy="96" r="3" fill="#A6543A" opacity="0.55" />
      <circle cx="64" cy="82" r="2.5" fill="#D6A066" opacity="0.7" />
    </motion.svg>
  );
}
