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
    <div className="antlers-organic-canvas min-h-dvh">
      <PublicPageHero
        eyebrow="What We Offer"
        title="Built for"
        accentWord="Trusted Sharing"
        description="Antlers brings borrowing, lending, donations, and community swaps together in one calm, accountable space."
        imageSrc={ANTLERS_MEDIA.antlers3}
        imageAlt="Antlers community sharing offerings"
      />

      {/* Core Four Offerings */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {OFFERINGS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="group flex flex-col justify-between rounded-2xl border border-[#E8E8DF] bg-white p-7 shadow-[0_12px_34px_-16px_rgba(36,75,56,0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-[#A9BCA0] dark:border-[#faf6f1]/12 dark:bg-[#1a1411] dark:shadow-xl dark:hover:border-[#d99b52]/40 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#DCE8D8] bg-[#E9F1E7] text-[#244B38] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-[family-name:var(--font-montserrat)] text-xs font-semibold tracking-[0.22em] text-[#737D74] dark:text-[#a6988a]">
                      {item.index}
                    </span>
                  </div>

                  <h2 className="mt-6 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#faf6f1]">
                    {item.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-[#E8E8DF] pt-4 dark:border-[#faf6f1]/8">
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#244B38] transition-colors hover:text-[#315C43] dark:text-[#ecc086] dark:hover:text-[#faf6f1]"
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

        {/* Visual Editorial Band */}
        <RevealSection className="mt-16 grid grid-cols-1 items-center gap-10 rounded-3xl border border-[#DCE8D8] bg-[#F8F8F2] p-6 shadow-xs dark:border-[#faf6f1]/10 dark:bg-[#16110e] sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE8D8] bg-[#E9F1E7] px-3.5 py-1 text-xs font-semibold text-[#244B38] dark:border-[#d99b52]/30 dark:bg-[#d99b52]/10 dark:text-[#ecc086]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Accountable by Design</span>
            </div>
            <h2 className="mt-4 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#faf6f1] sm:text-3xl">
              Every Listing Reviewed. Every Handoff Tracked.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6] sm:text-base">
              Public browsing is always open so anyone can explore the
              community collection. When you are ready to request or share an
              item, verified Google Sign-In and two-sided handover confirmations
              keep every exchange transparent.
            </p>
          </div>

          <div className="lg:col-span-6">
            <ParallaxMedia
              distance={18}
              className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#E8E8DF] shadow-md dark:border-[#d99b52]/20"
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
