"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LogIn, PackageOpen, PlusCircle } from "lucide-react";
import { CategoryFilter } from "@/components/home/CategoryFilter";
import { HomeHero } from "@/components/home/HomeHero";
import { ItemCard } from "@/components/home/ItemCard";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { RevealSection } from "@/lib/motion/RevealSection";
import type { Item } from "@/types/item";
import "@/styles/home-page.css";

interface HomePageViewProps {
  /** Real items fetched from backend/Firestore when available; never fabricated */
  initialItems?: Item[];
}

export function HomePageView({ initialItems = [] }: HomePageViewProps) {
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();
  const [activeCategory, setActiveCategory] = useState("all");

  const items =
    activeCategory === "all"
      ? initialItems
      : initialItems.filter(
          (item) => item.category.toLowerCase() === activeCategory.toLowerCase()
        );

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
              Browse community-shared items available for borrowing, lending,
              and swapping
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
            <div className="mx-auto max-w-xl rounded-2xl border border-[#faf6f1]/14 bg-[#1a1411]/90 p-10 text-center text-[#faf6f1] shadow-xl">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#d99b52]/35 bg-[#d99b52]/12 text-[#ecc086]">
                <PackageOpen className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#faf6f1]">
                No Community Listings Yet
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#cfc3b6]">
                {activeCategory === "all"
                  ? "Live items shared by Antlers members will appear here once community listings are published."
                  : "There are currently no published items in this category."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {activeCategory !== "all" ? (
                  <button
                    type="button"
                    onClick={() => setActiveCategory("all")}
                    className="cursor-pointer rounded-full border border-[#faf6f1]/25 px-5 py-2.5 text-sm font-semibold text-[#faf6f1] transition-colors hover:bg-[#faf6f1]/10"
                  >
                    View All Categories
                  </button>
                ) : null}
                {isAuthenticated ? (
                  <Link
                    href="/dashboard?intent=lend"
                    className="inline-flex items-center gap-2 rounded-full bg-[#d99b52] px-5 py-2.5 text-sm font-semibold text-[#120f0d] transition-colors hover:bg-[#ecc086]"
                  >
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    <span>List an Item</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={isAuthenticating}
                    onClick={() =>
                      void triggerGoogleSignIn("/dashboard?intent=lend")
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#d99b52] px-5 py-2.5 text-sm font-semibold text-[#120f0d] transition-colors hover:bg-[#ecc086] disabled:opacity-60"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isAuthenticating
                        ? "Signing in..."
                        : "Login to Share an Item"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </RevealSection>
      </section>
    </>
  );
}
