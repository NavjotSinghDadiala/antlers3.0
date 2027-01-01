"use client";

import { motion, useReducedMotion } from "framer-motion";

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface EditorialDonutChartProps {
  title: string;
  subtitle?: string;
  centerLabel: string;
  segments: DonutSegment[];
  tone?: "espresso" | "parchment";
  footerNote?: string;
}

export function EditorialDonutChart({
  title,
  subtitle,
  centerLabel,
  segments,
  tone = "parchment",
  footerNote,
}: EditorialDonutChartProps) {
  const prefersReducedMotion = useReducedMotion();
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);

  const radius = 56;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  // Build cumulative arc offsets for non-zero segments
  let cumulative = 0;
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const fraction = total > 0 ? s.value / total : 0;
      const length = Math.max(0, fraction * circumference - 2.5);
      const offset = -cumulative * circumference;
      cumulative += fraction;
      return { ...s, length, offset, pct: Math.round(fraction * 100) };
    });

  const isEspresso = tone === "espresso";

  return (
    <div
      className={
        isEspresso
          ? "relative overflow-hidden rounded-[24px] border border-[#42332B] bg-[#2B211C] p-5 text-[#F2E9DC] shadow-[0_20px_48px_-18px_rgba(43,33,28,0.45)] dark:border-[#C08045]/25 dark:bg-[#241B16] sm:rounded-[28px] sm:p-6"
          : "relative overflow-hidden rounded-[24px] border border-[#DFD2C0] bg-[#FBF7F0] p-5 text-[#2B211C] shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] dark:text-[#F2E9DC] sm:rounded-[28px] sm:p-6"
      }
    >
      {/* Subtle warm corner glow */}
      <div
        aria-hidden="true"
        className={
          isEspresso
            ? "pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#C08045]/18 blur-2xl"
            : "pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#F2E9DC]/80 blur-2xl dark:bg-[#C08045]/10"
        }
      />

      <div className="relative z-10">
        <h3
          className={`font-[family-name:var(--font-playfair)] text-xl font-bold ${
            isEspresso ? "text-[#F2E9DC]" : "text-[#2B211C] dark:text-[#F2E9DC]"
          }`}
        >
          {title}
        </h3>
        {subtitle ? (
          <p
            className={`mt-0.5 text-xs ${
              isEspresso
                ? "text-[#CBBBA8]"
                : "text-[#6E5C4F] dark:text-[#CBBBA8]"
            }`}
          >
            {subtitle}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
          {/* SVG Donut Ring */}
          <div className="relative flex h-36 w-36 shrink-0 items-center justify-center sm:h-40 sm:w-40">
            <svg
              viewBox="0 0 156 156"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={`${title}: ${total} ${centerLabel}`}
            >
              {/* Track */}
              <circle
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke={isEspresso ? "rgba(242,233,220,0.12)" : "rgba(43,33,28,0.08)"}
                strokeWidth={strokeWidth}
              />

              {arcs.map((arc, idx) => (
                <motion.circle
                  key={arc.label}
                  cx="78"
                  cy="78"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="butt"
                  strokeDasharray={`${arc.length} ${circumference}`}
                  strokeDashoffset={arc.offset}
                  initial={
                    prefersReducedMotion
                      ? undefined
                      : { strokeDasharray: `0 ${circumference}` }
                  }
                  animate={{ strokeDasharray: `${arc.length} ${circumference}` }}
                  transition={{
                    duration: 0.75,
                    delay: idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              ))}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className={`font-[family-name:var(--font-playfair)] text-3xl font-bold leading-none ${
                  isEspresso
                    ? "text-[#F2E9DC]"
                    : "text-[#2B211C] dark:text-[#F2E9DC]"
                }`}
              >
                {total}
              </span>
              <span
                className={`mt-1 text-[11px] font-medium ${
                  isEspresso
                    ? "text-[#CBBBA8]"
                    : "text-[#6E5C4F] dark:text-[#CBBBA8]"
                }`}
              >
                {centerLabel}
              </span>
            </div>
          </div>

          {/* Structured Legend */}
          <ul className="w-full min-w-0 flex-1 space-y-2.5">
            {segments.map((seg) => {
              const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
              return (
                <li
                  key={seg.label}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span
                      className={`truncate font-medium ${
                        isEspresso
                          ? "text-[#E6D9C7]"
                          : "text-[#42332B] dark:text-[#E6D9C7]"
                      }`}
                    >
                      {seg.label}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2.5 tabular-nums">
                    <strong
                      className={
                        isEspresso
                          ? "text-[#F2E9DC]"
                          : "text-[#2B211C] dark:text-[#F2E9DC]"
                      }
                    >
                      {seg.value}
                    </strong>
                    <span
                      className={`w-9 text-right text-[11px] ${
                        isEspresso
                          ? "text-[#CBBBA8]/85"
                          : "text-[#7A6759] dark:text-[#CBBBA8]/80"
                      }`}
                    >
                      {pct}%
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {footerNote ? (
          <p
            className={`mt-5 border-t pt-3 text-xs ${
              isEspresso
                ? "border-[#F2E9DC]/10 text-[#CBBBA8]"
                : "border-[#E6D9C7] text-[#6E5C4F] dark:border-[#F2E9DC]/10 dark:text-[#CBBBA8]"
            }`}
          >
            {footerNote}
          </p>
        ) : null}
      </div>
    </div>
  );
}
