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
  /** Light Mode V2 distinctive colour family per category */
  activeBg: string;
  idleIcon: string;
  idleHover: string;
}

export const DISCOVERY_CATEGORIES: CategoryOption[] = [
  {
    key: "all",
    label: "All",
    icon: LayoutGrid,
    activeBg: "bg-[#B85D42] dark:bg-[#d99b52]",
    idleIcon: "text-[#B85D42] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#FCEEE9] hover:text-[#B85D42]",
  },
  {
    key: "tools",
    label: "Tools",
    icon: Wrench,
    activeBg: "bg-[#B85D42] dark:bg-[#d99b52]",
    idleIcon: "text-[#B85D42] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#FCEEE9] hover:text-[#B85D42]",
  },
  {
    key: "electronics",
    label: "Electronics",
    icon: Cpu,
    activeBg: "bg-[#356F76] dark:bg-[#d99b52]",
    idleIcon: "text-[#356F76] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#ECF5F6] hover:text-[#356F76]",
  },
  {
    key: "books",
    label: "Books",
    icon: BookOpen,
    activeBg: "bg-[#916D1F] dark:bg-[#d99b52]",
    idleIcon: "text-[#916D1F] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#FBF5E4] hover:text-[#916D1F]",
  },
  {
    key: "sports_equipment",
    label: "Sports",
    icon: Dumbbell,
    activeBg: "bg-[#435739] dark:bg-[#d99b52]",
    idleIcon: "text-[#435739] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#EFF4EB] hover:text-[#435739]",
  },
  {
    key: "musical_instruments",
    label: "Music",
    icon: Music,
    activeBg: "bg-[#6B558E] dark:bg-[#d99b52]",
    idleIcon: "text-[#6B558E] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#F3EFF9] hover:text-[#6B558E]",
  },
  {
    key: "event_props",
    label: "Event Props",
    icon: Theater,
    activeBg: "bg-[#9C5B60] dark:bg-[#d99b52]",
    idleIcon: "text-[#9C5B60] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#FAF0F0] hover:text-[#9C5B60]",
  },
  {
    key: "outdoor_gear",
    label: "Outdoor",
    icon: Tent,
    activeBg: "bg-[#435739] dark:bg-[#d99b52]",
    idleIcon: "text-[#435739] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#EFF4EB] hover:text-[#435739]",
  },
  {
    key: "home_essentials",
    label: "Home",
    icon: Home,
    activeBg: "bg-[#916D1F] dark:bg-[#d99b52]",
    idleIcon: "text-[#916D1F] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#FBF5E4] hover:text-[#916D1F]",
  },
  {
    key: "others",
    label: "Others",
    icon: Sparkles,
    activeBg: "bg-[#6B558E] dark:bg-[#d99b52]",
    idleIcon: "text-[#6B558E] dark:text-[#ecc086]",
    idleHover: "hover:bg-[#F3EFF9] hover:text-[#6B558E]",
  },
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
      className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto rounded-2xl border border-[#CBE2E5] bg-[#ECF5F6]/85 p-2 backdrop-blur-md dark:border-[#faf6f1]/12 dark:bg-[#16110e]/75 sm:flex-wrap sm:justify-center sm:overflow-visible"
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
                : `text-[#34352F] ${category.idleHover} dark:text-[#e9dfd6] dark:hover:bg-[#faf6f1]/[0.07] dark:hover:text-[#faf6f1]`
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
                className={`absolute inset-0 rounded-full shadow-sm dark:shadow-md ${category.activeBg}`}
              />
            ) : null}

            <Icon
              className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                isActive ? "text-white dark:text-[#120f0d]" : category.idleIcon
              }`}
              aria-hidden="true"
            />
            <span className="relative z-10">{category.label}</span>
            {typeof count === "number" && count > 0 ? (
              <span
                className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white dark:bg-[#120f0d]/15 dark:text-[#120f0d]"
                    : "bg-white text-[#34352F] dark:bg-[#faf6f1]/10 dark:text-[#cfc3b6]"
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
