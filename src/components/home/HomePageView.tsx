"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  LogIn,
  PackageOpen,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { CategoryFilter } from "@/components/home/CategoryFilter";
import { HomeHero } from "@/components/home/HomeHero";
import { ItemCard } from "@/components/home/ItemCard";
import { useAuth } from "@/features/authentication/context/AuthContext";
import type { DiscoveryDataStatus } from "@/lib/items/public-items.server";
import { RevealSection } from "@/lib/motion/RevealSection";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import type { Item } from "@/types/item";
import "@/styles/home-page.css";

interface HomePageViewProps {
  /** Real approved items fetched from Firestore when configured; never fabricated */
  initialItems?: Item[];
  dataStatus?: DiscoveryDataStatus;
  errorMessage?: string;
}

const LISTING_TYPES = [
  { key: "all", label: "All Types" },
  { key: "lend", label: "Lend" },
  { key: "donate", label: "Donate" },
] as const;

export function HomePageView({
  initialItems = [],
  dataStatus = "ready",
  errorMessage,
}: HomePageViewProps) {
  const router = useRouter();
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  const [activeCategory, setActiveCategory] = useState("all");
  const [activeType, setActiveType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: initialItems.length };
    for (const item of initialItems) {
      const key = item.category.toLowerCase();
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [initialItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (
        activeCategory !== "all" &&
        item.category.toLowerCase() !== activeCategory.toLowerCase()
      ) {
        return false;
      }
      if (
        activeType !== "all" &&
        item.type.toLowerCase() !== activeType.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const haystack =
          `${item.name} ${item.description} ${item.location} ${item.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [initialItems, activeCategory, activeType, searchQuery]);

  const hasActiveFilters =
    activeCategory !== "all" || activeType !== "all" || searchQuery.trim() !== "";

  const resetFilters = () => {
    setActiveCategory("all");
    setActiveType("all");
    setSearchQuery("");
  };

  const handleRetry = () => {
    setIsRefreshing(true);
    router.refresh();
    window.setTimeout(() => setIsRefreshing(false), 600);
  };

  return (
    <div className="min-h-dvh bg-white text-[#29332D] dark:bg-[#120f0d] dark:text-[#faf6f1]">
      <HomeHero isAuthenticated={isAuthenticated} />

      <section
        id="available-items"
        aria-label="Community Collection"
        className="relative -mt-px overflow-hidden px-4 py-16 sm:px-6 lg:px-10 lg:py-20"
      >
        <div className="glass-bg" aria-hidden="true"></div>

        <RevealSection className="glass-outer-box mx-auto max-w-6xl">
          {/* Collection Header */}
          <div className="text-center">
            <span className="block text-xs font-semibold uppercase tracking-[0.24em] text-[#356F76] dark:text-[#ecc086]">
              Our Collection
            </span>
            <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#34352F] dark:text-[#faf6f1] sm:text-4xl md:text-5xl">
              Available Items
            </h2>

            <div className="coffee-divider">
              <span></span>
              <Image
                src={ANTLERS_MEDIA.emblemSmall}
                alt="Antlers emblem"
                width={52}
                height={52}
                className="mx-3 h-11 w-auto object-contain"
              />
              <span></span>
            </div>

            <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#5B665E] dark:text-[#e9dfd6]/90 sm:text-base">
              Browse community-shared items available for borrowing, lending,
              and donating
            </p>
          </div>

          {/* Search & Listing-Type Toolbar */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737D74] dark:text-[#a6988a]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items, locations, or categories..."
                aria-label="Search community items"
                className="w-full rounded-full border border-[#CBE2E5] bg-[#ECF5F6]/70 py-2.5 pl-10 pr-9 text-sm text-[#34352F] placeholder:text-[#63625A] transition-colors focus:border-[#356F76] focus:bg-white focus:outline-none dark:border-[#faf6f1]/15 dark:bg-[#16110e]/85 dark:text-[#faf6f1] dark:placeholder:text-[#a6988a] dark:focus:border-[#d99b52]"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#737D74] hover:text-[#29332D] dark:text-[#a6988a] dark:hover:text-[#faf6f1]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div
              role="group"
              aria-label="Filter by listing type"
              className="inline-flex self-start rounded-full border border-[#E8DFD1] bg-[#F8F5EF] p-1 dark:border-[#faf6f1]/12 dark:bg-[#16110e]/80 sm:self-auto"
            >
              {LISTING_TYPES.map((lt) => {
                const active = activeType === lt.key;
                return (
                  <button
                    key={lt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveType(lt.key)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#B85D42] text-white dark:bg-[#d99b52] dark:text-[#120f0d]"
                        : "text-[#63625A] hover:text-[#B85D42] dark:text-[#cfc3b6] dark:hover:text-[#faf6f1]"
                    }`}
                  >
                    {lt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="mt-4 mb-10">
            <CategoryFilter
              activeCategory={activeCategory}
              onChange={setActiveCategory}
              counts={initialItems.length > 0 ? categoryCounts : undefined}
            />
          </div>

          {/* Content States: Error | Real Items Grid | Filtered Empty | Unpopulated Empty */}
          {dataStatus === "error" ? (
            <div
              role="alert"
              className="mx-auto max-w-lg rounded-2xl border border-[#E8D4B8] bg-[#F8F8F2] p-10 text-center shadow-sm dark:border-[#d99b52]/30 dark:bg-[#16110e]/92 dark:shadow-xl"
            >
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#E8D4B8] bg-[#FCF4E8] text-[#9A5D24] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
                <AlertTriangle className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#faf6f1]">
                Unable to Load Listings
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6]">
                {errorMessage ||
                  "We could not fetch live community items right now. Please try again shortly."}
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={handleRetry}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#244B38] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#315C43] disabled:opacity-60 dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{isRefreshing ? "Refreshing..." : "Try Again"}</span>
                </button>
              </div>
            </div>
          ) : filteredItems.length > 0 ? (
            <>
              <div className="mb-5 flex items-center justify-between text-xs font-medium text-[#5B665E] dark:text-[#cfc3b6]">
                <span>
                  Showing{" "}
                  <strong className="text-[#29332D] dark:text-[#faf6f1]">
                    {filteredItems.length}
                  </strong>{" "}
                  {filteredItems.length === 1 ? "item" : "items"}
                </span>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[#244B38] hover:text-[#315C43] dark:text-[#ecc086] dark:hover:text-[#faf6f1]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset filters</span>
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {filteredItems.map((item) => (
                    <ItemCard key={item.id} item={item} />
                  ))}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="mx-auto max-w-xl rounded-2xl border border-[#F0CBBF] bg-[#FAF0F0]/75 p-10 text-center text-[#34352F] shadow-sm dark:border-[#faf6f1]/14 dark:bg-[#16110e]/92 dark:text-[#faf6f1] dark:shadow-xl">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#F0CBBF] bg-[#FCEEE9] text-[#B85D42] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
                <PackageOpen className="h-7 w-7" aria-hidden="true" />
              </div>

              <h3 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1]">
                {hasActiveFilters && initialItems.length > 0
                  ? "No Matching Listings"
                  : "No Community Listings Yet"}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6]">
                {hasActiveFilters && initialItems.length > 0
                  ? "No approved items match your current category or search filters."
                  : dataStatus === "unconfigured"
                    ? "Live Firestore listings will appear here automatically once server database credentials are connected and members publish approved items."
                    : "There are no approved community listings published yet. Be the first to share something useful with Antlers."}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E8DFD1] bg-white px-5 py-2.5 text-sm font-semibold text-[#34352F] transition-colors hover:bg-[#FCEEE9] hover:text-[#B85D42] dark:border-[#faf6f1]/25 dark:bg-transparent dark:text-[#faf6f1] dark:hover:bg-[#faf6f1]/10"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Reset Filters</span>
                  </button>
                ) : null}

                {isAuthenticated ? (
                  <Link
                    href="/dashboard?intent=lend"
                    className="inline-flex items-center gap-2 rounded-full bg-[#B85D42] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9F4C34] dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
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
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#B85D42] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9F4C34] disabled:opacity-60 dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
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
    </div>
  );
}
