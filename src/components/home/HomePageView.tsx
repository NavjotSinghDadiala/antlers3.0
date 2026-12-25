"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PackageOpen, PlusCircle } from "lucide-react";
import { CategoryFilter } from "@/components/home/CategoryFilter";
import { HomeHero } from "@/components/home/HomeHero";
import { ItemCard } from "@/components/home/ItemCard";
import { demoItems } from "@/data/demo-items";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { RevealSection } from "@/lib/motion/RevealSection";
import "@/styles/home-page.css";

export function HomePageView() {
  const { isAuthenticated } = useAuth();
  const [activeCategory, setActiveCategory] = useState("all");

  const items = useMemo(() => {
    if (activeCategory === "all") return demoItems;
    return demoItems.filter(
      (item) => item.category.toLowerCase() === activeCategory.toLowerCase()
    );
  }, [activeCategory]);

  return (
    <>
      <HomeHero isAuthenticated={isAuthenticated} />

      <section
        id="available-items"
        className="relative overflow-hidden px-4 py-16 sm:px-6 lg:px-10 lg:py-20"
      >
        <div className="glass-bg" aria-hidden="true"></div>

        <RevealSection className="glass-outer-box mx-auto max-w-6xl">
          <div className="text-center">
            <span className="block text-xs font-semibold uppercase tracking-[0.22em] text-[#ecc086]">
              Our Collection
            </span>
            <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#faf6f1] sm:text-4xl md:text-5xl">
              Available Items
            </h2>

            <div className="coffee-divider">
              <span></span>
              <Image
                src="/assets/Antlers.png"
                alt="Antlers emblem"
                width={56}
                height={56}
                className="mx-3 h-12 w-auto object-contain"
              />
              <span></span>
            </div>

            <p className="mx-auto mb-8 max-w-xl text-sm text-[#e9dfd6]/90 sm:text-base">
              Browse our collection of items shared by community members
            </p>
          </div>

          <CategoryFilter
            activeCategory={activeCategory}
            onChange={setActiveCategory}
          />

          {items.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#4a2e1f]/15 bg-[#f5efe9] p-10 text-center text-[#2c1d15] shadow-md">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#e9dfd6] text-[#4a2e1f]">
                <PackageOpen className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="font-[family-name:var(--font-playfair)] text-xl font-bold">
                No Items Available
              </h3>
              <p className="mt-2 text-sm text-[#5c493d]">
                Check back later for new items or be the first to list
                something!
              </p>
              {isAuthenticated ? (
                <div className="mt-5">
                  <Link
                    href="/dashboard?intent=lend"
                    className="inline-flex items-center gap-2 rounded-full border border-[#4a2e1f] px-5 py-2 text-sm font-semibold text-[#4a2e1f] transition-colors hover:bg-[#4a2e1f] hover:text-[#faf6f1]"
                  >
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    <span>List an Item</span>
                  </Link>
                </div>
              ) : null}
            </div>
          )}
        </RevealSection>
      </section>
    </>
  );
}
