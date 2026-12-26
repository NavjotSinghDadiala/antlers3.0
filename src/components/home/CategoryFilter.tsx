"use client";

import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  Cpu,
  Dumbbell,
  Home,
  LayoutGrid,
  Music,
  Sparkles,
  Tent,
  Theater,
  Wrench,
} from "lucide-react";
import { ANTLERS_SIDEBAR_SPRING } from "@/lib/motion/presets";

export interface CategoryOption {
  key: string;
  label: string;
  icon: LucideIcon;
}

export const DISCOVERY_CATEGORIES: CategoryOption[] = [
  { key: "all", label: "All", icon: LayoutGrid },
  { key: "tools", label: "Tools", icon: Wrench },
  { key: "electronics", label: "Electronics", icon: Cpu },
  { key: "books", label: "Books", icon: BookOpen },
  { key: "sports_equipment", label: "Sports", icon: Dumbbell },
  { key: "musical_instruments", label: "Music", icon: Music },
  { key: "event_props", label: "Event Props", icon: Theater },
  { key: "outdoor_gear", label: "Outdoor", icon: Tent },
  { key: "home_essentials", label: "Home", icon: Home },
  { key: "others", label: "Others", icon: Sparkles },
];

interface CategoryFilterProps {
  activeCategory: string;
  onChange: (category: string) => void;
  counts?: Record<string, number>;
}

export function CategoryFilter({
  activeCategory,
  onChange,
  counts,
}: CategoryFilterProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="group"
      aria-label="Filter items by category"
      className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto rounded-2xl border border-[#E8E8DF] bg-[#F8F8F2]/90 p-2 backdrop-blur-md dark:border-[#faf6f1]/12 dark:bg-[#16110e]/75 sm:flex-wrap sm:justify-center sm:overflow-visible"
    >
      {DISCOVERY_CATEGORIES.map((category) => {
        const Icon = category.icon;
        const isActive = activeCategory === category.key;
        const count = counts?.[category.key];

        return (
          <button
            key={category.key}
            type="button"
            data-category={category.key}
            aria-pressed={isActive}
            onClick={() => onChange(category.key)}
            className={`relative inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors duration-200 sm:px-4 sm:text-sm ${
              isActive
                ? "text-white dark:text-[#120f0d]"
                : "text-[#5B665E] hover:bg-[#E9F1E7] hover:text-[#244B38] dark:text-[#e9dfd6] dark:hover:bg-[#faf6f1]/[0.07] dark:hover:text-[#faf6f1]"
            }`}
          >
            {isActive ? (
              <motion.span
                layoutId="antlers-category-pill"
                transition={
                  prefersReducedMotion
                    ? { duration: 0.1 }
                    : ANTLERS_SIDEBAR_SPRING
                }
                className="absolute inset-0 rounded-full bg-[#244B38] shadow-sm dark:bg-[#d99b52] dark:shadow-md"
              />
            ) : null}

            <Icon
              className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                isActive
                  ? "text-white dark:text-[#120f0d]"
                  : "text-[#687C50] dark:text-[#ecc086]"
              }`}
              aria-hidden="true"
            />
            <span className="relative z-10">{category.label}</span>
            {typeof count === "number" && count > 0 ? (
              <span
                className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white dark:bg-[#120f0d]/15 dark:text-[#120f0d]"
                    : "bg-[#E9F1E7] text-[#244B38] dark:bg-[#faf6f1]/10 dark:text-[#cfc3b6]"
                }`}
              >
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
