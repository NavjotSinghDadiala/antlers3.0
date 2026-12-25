"use client";

import type { LucideIcon } from "lucide-react";
import {
  Dumbbell,
  Gem,
  LayoutGrid,
  Music,
  Pencil,
  Sparkles,
  Theater,
  Wrench,
} from "lucide-react";

const categories: Array<{ key: string; label: string; icon: LucideIcon }> = [
  { key: "all", label: "All", icon: LayoutGrid },
  { key: "jewellery", label: "Jewellery", icon: Gem },
  { key: "stationery", label: "Stationery", icon: Pencil },
  { key: "sports_equipment", label: "Sports Equipment", icon: Dumbbell },
  { key: "event_props", label: "Event Props", icon: Theater },
  { key: "tools", label: "Tools", icon: Wrench },
  { key: "musical_instruments", label: "Musical Instruments", icon: Music },
  { key: "others", label: "Others", icon: Sparkles },
];

interface CategoryFilterProps {
  activeCategory: string;
  onChange: (category: string) => void;
}

export function CategoryFilter({
  activeCategory,
  onChange,
}: CategoryFilterProps) {
  return (
    <div className="mb-10 flex justify-center">
      <div className="flex flex-wrap justify-center gap-2 rounded-3xl border border-[#faf6f1]/12 bg-[#16110e]/60 p-2.5 backdrop-blur-md">
        {categories.map((category) => {
          const Icon = category.icon;
          const isActive = activeCategory === category.key;
          return (
            <button
              key={category.key}
              type="button"
              data-category={category.key}
              aria-pressed={isActive}
              onClick={() => onChange(category.key)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                isActive
                  ? "border-[#c96a52] bg-[#c96a52] text-[#faf6f1] shadow-md"
                  : "border-[#faf6f1]/18 bg-[#faf6f1]/[0.05] text-[#f5efe9] hover:border-[#d99b52]/60 hover:bg-[#d99b52]/20"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{category.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
