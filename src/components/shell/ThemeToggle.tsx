"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";

interface ThemeToggleProps {
  /** Compact icon-only button for top bars & collapsed sidebar rail */
  compact?: boolean;
  /** Optional class override */
  className?: string;
}

export function ThemeToggle({ compact = false, className = "" }: ThemeToggleProps) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = mounted ? theme === "dark" : false;

  const label = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        title={label}
        data-testid="theme-toggle"
        className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#29332D]/15 bg-white/85 text-[#244B38] shadow-xs backdrop-blur-md transition-all duration-200 hover:border-[#244B38]/40 hover:bg-[#E9F1E7] dark:border-[#faf6f1]/18 dark:bg-[#1a1411]/80 dark:text-[#ecc086] dark:hover:border-[#d99b52]/55 dark:hover:bg-[#261d17] ${className}`}
      >
        {isDark ? (
          <Sun className="h-4 w-4 transition-transform duration-200" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 transition-transform duration-200" aria-hidden="true" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      data-testid="theme-toggle"
      className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-[#29332D]/12 bg-[#F8F8F2] px-3 py-2 text-xs font-semibold text-[#29332D] transition-all duration-200 hover:border-[#244B38]/35 hover:bg-[#E9F1E7] dark:border-[#faf6f1]/12 dark:bg-[#faf6f1]/[0.04] dark:text-[#e9dfd6] dark:hover:border-[#d99b52]/40 dark:hover:bg-[#faf6f1]/[0.08] ${className}`}
    >
      <span className="inline-flex items-center gap-2">
        {isDark ? (
          <Sun className="h-3.5 w-3.5 text-[#ecc086]" aria-hidden="true" />
        ) : (
          <Moon className="h-3.5 w-3.5 text-[#244B38]" aria-hidden="true" />
        )}
        <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
      </span>
      <span className="rounded-full border border-[#29332D]/10 bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#5B665E] dark:border-[#faf6f1]/12 dark:bg-[#120f0d] dark:text-[#a6988a]">
        {isDark ? "Off" : "On"}
      </span>
    </button>
  );
}
