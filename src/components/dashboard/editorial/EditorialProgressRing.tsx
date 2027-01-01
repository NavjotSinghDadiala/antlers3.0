"use client";

import { motion, useReducedMotion } from "framer-motion";

interface EditorialProgressRingProps {
  percentage: number;
  label: string;
  sublabel?: string;
  color?: string;
  size?: number;
}

export function EditorialProgressRing({
  percentage,
  label,
  sublabel,
  color = "#C08045",
  size = 84,
}: EditorialProgressRingProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashLength = (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`${label}: ${clamped}%`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-[#2B211C]/10 dark:text-[#F2E9DC]/12"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            initial={
              prefersReducedMotion
                ? { strokeDasharray: `${dashLength} ${circumference}` }
                : { strokeDasharray: `0 ${circumference}` }
            }
            animate={{ strokeDasharray: `${dashLength} ${circumference}` }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <span className="absolute font-[family-name:var(--font-playfair)] text-base font-bold text-[#2B211C] dark:text-[#F2E9DC]">
          {clamped}%
        </span>
      </div>
      <p className="mt-2 text-xs font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
        {label}
      </p>
      {sublabel ? (
        <p className="text-[11px] text-[#6E5C4F] dark:text-[#CBBBA8]">
          {sublabel}
        </p>
      ) : null}
    </div>
  );
}
