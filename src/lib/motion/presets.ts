import type { Transition, Variants } from "framer-motion";

/**
 * Antlers 3.0 Motion Presets
 * Tuned for warm, unhurried, tactile choreography without delaying interaction.
 */
export const ANTLERS_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const ANTLERS_TRANSITION: Transition = {
  duration: 0.45,
  ease: ANTLERS_EASE,
};

export const ANTLERS_FAST_TRANSITION: Transition = {
  duration: 0.22,
  ease: ANTLERS_EASE,
};

export const ANTLERS_SIDEBAR_SPRING: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 34,
  mass: 0.85,
};

export const REVEAL_VARIANTS: Variants = {
  hidden: {
    opacity: 0,
    y: 18,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: ANTLERS_TRANSITION,
  },
};

export const REDUCED_REVEAL_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.15 },
  },
};

export const STAGGER_CONTAINER_VARIANTS: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};
