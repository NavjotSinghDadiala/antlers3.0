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
  },
  {
    index: "02",
    title: "Simple Returns",
    description:
      "Request, approve, and confirm handovers and returns in a clear, two-sided flow so every lender stays in control of their belongings.",
    icon: RotateCcw,
    href: "/how-it-works",
    cta: "See the Lifecycle",
  },
  {
    index: "03",
    title: "Swap Features",
    description:
      "Submit an item to a scheduled swap event and receive a fair, randomized match from another community participant.",
    icon: RefreshCw,
    href: "/swap-events",
    cta: "Explore Swap Events",
  },
  {
    index: "04",
    title: "Real-time Chat",
    description:
      "Coordinate pickup times, locations, and return handoffs directly with borrowers and lenders inside transaction-scoped conversations.",
    icon: MessageSquare,
    href: "/dashboard?intent=chat",
    cta: "Open Messages",
  },
];

export default function WhatWeOfferPage() {
  return (
    <div className="min-h-dvh bg-[#120f0d] text-[#faf6f1]">
      <PublicPageHero
        eyebrow="What We Offer"
        title="Built for"
        accentWord="Trusted Sharing"
        description="Antlers brings borrowing, lending, donations, and community swaps together in one calm, accountable space."
        imageSrc={ANTLERS_MEDIA.antlers3}
        imageAlt="Antlers community sharing offerings"
      />

      {/* Core Four Offerings (Recovered from Antlers 2.0) */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {OFFERINGS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="group flex flex-col justify-between rounded-2xl border border-[#faf6f1]/12 bg-[#1a1411] p-7 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#d99b52]/40 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#d99b52]/35 bg-[#d99b52]/12 text-[#ecc086]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-[family-name:var(--font-montserrat)] text-xs font-semibold tracking-[0.22em] text-[#a6988a]">
                      {item.index}
                    </span>
                  </div>

                  <h2 className="mt-6 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#faf6f1]">
                    {item.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#cfc3b6]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#faf6f1]/8">
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#ecc086] transition-colors hover:text-[#faf6f1]"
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

        {/* Visual Editorial Band with Original Antlers Photography */}
        <RevealSection className="mt-16 grid grid-cols-1 items-center gap-10 rounded-3xl border border-[#faf6f1]/10 bg-[#16110e] p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d99b52]/30 bg-[#d99b52]/10 px-3.5 py-1 text-xs font-semibold text-[#ecc086]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Accountable by Design</span>
            </div>
            <h2 className="mt-4 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#faf6f1] sm:text-3xl">
              Every Listing Reviewed. Every Handoff Tracked.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#cfc3b6] sm:text-base">
              Public browsing is always open so anyone can explore the
              community collection. When you are ready to request or share an
              item, verified Google Sign-In and two-sided handover confirmations
              keep every exchange transparent.
            </p>
          </div>

          <div className="lg:col-span-6">
            <ParallaxMedia
              distance={18}
              className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#d99b52]/20"
            >
              <Image
                src={ANTLERS_MEDIA.antlers4}
                alt="Antlers community sharing values"
                fill
                loading="lazy"
                sizes="(min-width: 1024px) 44vw, 94vw"
                className="object-cover object-center"
              />
            </ParallaxMedia>
          </div>
        </RevealSection>
      </section>

      <PublicCtaBand
        heading="Start Exploring What Members Share"
        description="Browse the live collection without signing in, or sign in with Google to lend or borrow."
        returnTo="/home"
      />
    </div>
  );
}
