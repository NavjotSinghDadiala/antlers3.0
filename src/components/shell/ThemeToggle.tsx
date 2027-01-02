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
        onClick={(e) => toggleTheme(e.currentTarget)}
        aria-label={label}
        title={label}
        data-testid="theme-toggle"
        className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DFD2C0] bg-[#FBF7F0]/90 text-[#C08045] shadow-xs backdrop-blur-md transition-all duration-200 hover:border-[#C08045] hover:bg-white active:scale-95 dark:border-[#F2E9DC]/18 dark:bg-[#1F1713]/85 dark:text-[#E5AA6B] dark:hover:border-[#C08045]/60 dark:hover:bg-[#2B211C] ${className}`}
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
      onClick={(e) => toggleTheme(e.currentTarget)}
      aria-label={label}
      data-testid="theme-toggle"
      className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-[#4A3930] bg-[#362820] px-3 py-2 text-xs font-semibold text-[#F2E9DC] transition-all duration-200 hover:border-[#C08045]/55 hover:bg-[#42332B] active:scale-[0.98] dark:border-[#F2E9DC]/12 dark:bg-[#F2E9DC]/[0.05] dark:text-[#F2E9DC] dark:hover:border-[#C08045]/45 dark:hover:bg-[#F2E9DC]/[0.09] ${className}`}
    >
      <span className="inline-flex items-center gap-2">
        {isDark ? (
          <Sun className="h-4 w-4 text-[#E5AA6B]" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4 text-[#E5AA6B]" aria-hidden="true" />
        )}
        <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
      </span>
      <span className="rounded-full border border-[#5A463B] bg-[#2B211C] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#D5C6B5] dark:border-[#F2E9DC]/15 dark:bg-[#15100D] dark:text-[#CBBBA8]">
        {isDark ? "Off" : "On"}
      </span>
    </button>
  );
}
