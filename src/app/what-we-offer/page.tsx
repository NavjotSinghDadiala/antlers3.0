import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  MessageSquare,
  PackageOpen,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { PublicCtaBand } from "@/components/public/PublicCtaBand";
import { PublicPageHero } from "@/components/public/PublicPageHero";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { ParallaxMedia } from "@/lib/motion/ParallaxMedia";
import { RevealSection } from "@/lib/motion/RevealSection";

export const metadata: Metadata = {
  title: "What We Offer",
  description:
    "Explore what Antlers offers: community borrowing, simple returns, hidden-participation item swaps, and real-time member chat.",
};

const OFFERINGS = [
  {
    index: "01",
    title: "Community Borrowing",
    description:
      "Find useful tools, instruments, books, and essentials shared by real people around you—without needing to buy everything new.",
    icon: PackageOpen,
    href: "/home",
    cta: "Browse Collection",
    cardTint: "border-[#D4DFCC] hover:border-[#87977A] dark:border-[#faf6f1]/12",
    iconTint: "border-[#D4DFCC] bg-[#EFF4EB] text-[#435739] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    linkTint: "text-[#435739] hover:text-[#34352F] dark:text-[#ecc086] dark:hover:text-[#faf6f1]",
  },
  {
    index: "02",
    title: "Simple Returns",
    description:
      "Request, approve, and confirm handovers and returns in a clear, two-sided flow so every lender stays in control of their belongings.",
    icon: RotateCcw,
    href: "/how-it-works",
    cta: "See the Lifecycle",
    cardTint: "border-[#CBE2E5] hover:border-[#8EBBC0] dark:border-[#faf6f1]/12",
    iconTint: "border-[#CBE2E5] bg-[#ECF5F6] text-[#356F76] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    linkTint: "text-[#356F76] hover:text-[#34352F] dark:text-[#ecc086] dark:hover:text-[#faf6f1]",
  },
  {
    index: "03",
    title: "Swap Features",
    description:
      "Submit an item to a scheduled swap event and receive a fair, randomized match from another community participant.",
    icon: RefreshCw,
    href: "/swap-events",
    cta: "Explore Swap Events",
    cardTint: "border-[#EFE0B6] hover:border-[#D8B45C] dark:border-[#faf6f1]/12",
    iconTint: "border-[#EFE0B6] bg-[#FBF5E4] text-[#916D1F] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    linkTint: "text-[#916D1F] hover:text-[#34352F] dark:text-[#ecc086] dark:hover:text-[#faf6f1]",
  },
  {
    index: "04",
    title: "Real-time Chat",
    description:
      "Coordinate pickup times, locations, and return handoffs directly with borrowers and lenders inside transaction-scoped conversations.",
    icon: MessageSquare,
    href: "/dashboard?intent=chat",
    cta: "Open Messages",
    cardTint: "border-[#EDD1D2] hover:border-[#D9A7A8] dark:border-[#faf6f1]/12",
    iconTint: "border-[#EDD1D2] bg-[#FAF0F0] text-[#9C5B60] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    linkTint: "text-[#9C5B60] hover:text-[#34352F] dark:text-[#ecc086] dark:hover:text-[#faf6f1]",
  },
];

export default function WhatWeOfferPage() {
  return (
    <div className="antlers-organic-canvas min-h-dvh">
      <PublicPageHero
        eyebrow="What We Offer"
        title="Built for"
        accentWord="Trusted Sharing"
        description="Antlers brings borrowing, lending, donations, and community swaps together in one calm, accountable space."
        imageSrc={ANTLERS_MEDIA.antlers3}
        lightImageSrc={ANTLERS_MEDIA.editorialHeroSunlit}
        imageAlt="Antlers community sharing offerings"
        palette="terracotta"
      />

      {/* Core Four Offerings — Distinct Multi-Hue Editorial Cards */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {OFFERINGS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className={`group flex flex-col justify-between rounded-2xl border bg-white p-7 shadow-[0_12px_34px_-16px_rgba(52,53,47,0.1)] transition-all duration-300 hover:-translate-y-1 dark:bg-[#1a1411] dark:shadow-xl dark:hover:border-[#d99b52]/40 sm:p-8 ${item.cardTint}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border ${item.iconTint}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-[family-name:var(--font-montserrat)] text-xs font-semibold tracking-[0.22em] text-[#7D7B72] dark:text-[#a6988a]">
                      {item.index}
                    </span>
                  </div>

                  <h2 className="mt-6 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1]">
                    {item.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-[#E8DFD1]/80 pt-4 dark:border-[#faf6f1]/8">
                  <Link
                    href={item.href}
                    className={`inline-flex items-center gap-2 text-sm font-semibold transition-colors ${item.linkTint}`}
                  >
                    <span>{item.cta}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            );
          })}
        </RevealSection>
      </section>

      {/* Alternating Dusty-Rose / Blush Asymmetric Editorial Band */}
      <section className="antlers-blush-band border-y border-[#EDD1D2]/70 px-4 py-16 dark:border-[#faf6f1]/10 sm:px-6 lg:px-10 lg:py-20">
        <RevealSection className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 rounded-3xl border border-[#EDD1D2] bg-white/90 p-6 shadow-[0_18px_46px_-18px_rgba(156,91,96,0.14)] backdrop-blur-xs dark:border-[#faf6f1]/10 dark:bg-[#16110e] dark:shadow-none sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#EDD1D2] bg-[#FAF0F0] px-3.5 py-1 text-xs font-semibold text-[#9C5B60] dark:border-[#d99b52]/30 dark:bg-[#d99b52]/10 dark:text-[#ecc086]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Accountable by Design</span>
            </div>
            <h2 className="mt-4 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1] sm:text-3xl">
              Every Listing Reviewed. Every Handoff Tracked.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6] sm:text-base">
              Public browsing is always open so anyone can explore the
              community collection. When you are ready to request or share an
              item, verified Google Sign-In and two-sided handover confirmations
              keep every exchange transparent.
            </p>
          </div>

          <div className="lg:col-span-7">
            <ParallaxMedia
              distance={18}
              className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#EDD1D2] shadow-md dark:border-[#d99b52]/20"
            >
              <Image
                src={ANTLERS_MEDIA.editorialCommunityTable}
                alt="Neighbors exchanging a wrapped stack of books across a sunlit oak table"
                fill
                loading="lazy"
                sizes="(min-width: 1024px) 52vw, 94vw"
                className="object-cover object-center dark:hidden"
              />
              <Image
                src={ANTLERS_MEDIA.antlers4}
                alt="Antlers community sharing values"
                fill
                loading="lazy"
                sizes="(min-width: 1024px) 52vw, 94vw"
                className="hidden object-cover object-center dark:block"
              />
            </ParallaxMedia>
          </div>
        </RevealSection>
      </section>

      <PublicCtaBand
        heading="Start Exploring What Members Share"
        description="Browse the live collection without signing in, or sign in with Google to lend or borrow."
        returnTo="/home"
        bandClass="antlers-linen-band"
      />
    </div>
  );
}
