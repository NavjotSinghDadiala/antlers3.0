import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Compass,
  HandHelping,
  LogIn,
  MessageSquare,
  RotateCcw,
} from "lucide-react";
import { PublicCtaBand } from "@/components/public/PublicCtaBand";
import { PublicPageHero } from "@/components/public/PublicPageHero";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { RevealSection } from "@/lib/motion/RevealSection";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "Learn how Antlers works in five simple steps—from Google Sign-In and browsing to borrowing, in-app chat, and safe returns.",
};

const STEPS = [
  {
    number: "01",
    title: "Sign In with Google",
    description:
      "Explore publicly first—then sign in with your verified Google account in one click when you are ready to participate. No passwords or registration forms.",
    icon: LogIn,
    badge: "border-[#F0CBBF] bg-[#FCEEE9] text-[#B85D42] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    border: "border-[#F0CBBF]/80 hover:border-[#D47D61]",
  },
  {
    number: "02",
    title: "Browse Shared Items on Discover",
    description:
      "Search and filter approved community listings by category and type (Lend or Donate) on the Home discovery page.",
    icon: Compass,
    badge: "border-[#CBE2E5] bg-[#ECF5F6] text-[#356F76] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    border: "border-[#CBE2E5]/80 hover:border-[#8EBBC0]",
  },
  {
    number: "03",
    title: "Request to Borrow or Join a Swap",
    description:
      "Send a clear borrow request to the item owner, or submit an eligible item during an open community swap event.",
    icon: HandHelping,
    badge: "border-[#EFE0B6] bg-[#FBF5E4] text-[#916D1F] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    border: "border-[#EFE0B6]/80 hover:border-[#D8B45C]",
  },
  {
    number: "04",
    title: "Coordinate Pickup with In-App Chat",
    description:
      "Once approved, use transaction-scoped chat to agree on a convenient pickup time and meeting spot, with two-sided handover confirmation.",
    icon: MessageSquare,
    badge: "border-[#EDD1D2] bg-[#FAF0F0] text-[#9C5B60] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    border: "border-[#EDD1D2]/80 hover:border-[#D9A7A8]",
  },
  {
    number: "05",
    title: "Return Safely for the Next Member",
    description:
      "Initiate a return when you are done and confirm handoff together so items stay in circulation across the community.",
    icon: RotateCcw,
    badge: "border-[#D4DFCC] bg-[#EFF4EB] text-[#435739] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
    border: "border-[#D4DFCC]/80 hover:border-[#87977A]",
  },
];

const BORROW_LIFECYCLE = [
  "Pending Request",
  "Lender Approved",
  "Handover Confirmed (Active)",
  "Return Requested",
  "Return Confirmed (Completed)",
];

export default function HowItWorksPage() {
  return (
    <div className="antlers-organic-canvas min-h-dvh">
      <PublicPageHero
        eyebrow="How Antlers Works"
        title="Simple, Clear"
        accentWord="Sharing"
        description="Five transparent steps keep borrowing, lending, and returning effortless for everyone in the community."
        imageSrc={ANTLERS_MEDIA.antlers2}
        lightImageSrc={ANTLERS_MEDIA.whiteBg1}
        imageAlt="How Antlers community sharing works"
        palette="aqua"
      />

      {/* Five-Step Multi-Hue Journey with Atmospheric Photographic Backdrop */}
      <section className="relative overflow-hidden px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <Image
          src={ANTLERS_MEDIA.whiteBg2}
          alt=""
          aria-hidden="true"
          fill
          loading="lazy"
          sizes="100vw"
          className="pointer-events-none object-cover object-center opacity-68 contrast-[1.04] saturate-[1.06] dark:hidden"
        />
        <Image
          src={ANTLERS_MEDIA.background1}
          alt=""
          aria-hidden="true"
          fill
          loading="lazy"
          sizes="100vw"
          className="pointer-events-none hidden object-cover object-center opacity-25 dark:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F8F5EF]/58 via-[#FAF7F2]/44 to-[#F6F0E6]/62 dark:from-[#120f0d]/85 dark:via-[#16110e]/78 dark:to-[#120f0d]/90"
        />

        <div className="relative z-10 mx-auto max-w-5xl space-y-5">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <RevealSection key={step.number} delay={index * 0.04}>
                <article
                  className={`flex flex-col gap-5 rounded-2xl border bg-white/92 p-6 shadow-[0_10px_28px_-14px_rgba(52,53,47,0.12)] backdrop-blur-sm transition-colors dark:border-[#faf6f1]/12 dark:bg-[#1a1411]/90 dark:shadow-lg dark:hover:border-[#d99b52]/35 sm:flex-row sm:items-start sm:p-7 ${step.border}`}
                >
                  <div className="flex items-center gap-3 sm:flex-col sm:items-center">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${step.badge}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-[family-name:var(--font-montserrat)] text-xs font-bold tracking-[0.2em] text-[#7D7B72] dark:text-[#a6988a]">
                      STEP {step.number}
                    </span>
                  </div>

                  <div className="flex-1">
                    <h2 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#34352F] dark:text-[#faf6f1] sm:text-2xl">
                      {step.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6] sm:text-base">
                      {step.description}
                    </p>
                  </div>
                </article>
              </RevealSection>
            );
          })}
        </div>
      </section>

      {/* Alternating Muted Aqua Lifecycle Band */}
      <section className="antlers-aqua-band border-y border-[#CBE2E5]/80 px-4 py-16 dark:border-[#faf6f1]/10 sm:px-6 lg:px-10">
        <RevealSection className="mx-auto max-w-5xl rounded-3xl border border-[#CBE2E5] bg-white/92 p-7 shadow-sm dark:border-[#d99b52]/22 dark:bg-[#16110e] sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#356F76] dark:text-[#ecc086]">
            Two-Sided Accountability
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1] sm:text-3xl">
            Borrow &amp; Return Lifecycle
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6]">
            Both borrower and lender confirm each physical handoff so there is
            never ambiguity about where an item is.
          </p>

          <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {BORROW_LIFECYCLE.map((stage, idx) => (
              <li
                key={stage}
                className="flex items-start gap-2.5 rounded-xl border border-[#CBE2E5]/70 bg-[#ECF5F6]/55 p-3.5 text-xs font-medium text-[#34352F] dark:border-[#faf6f1]/10 dark:bg-[#1a1411] dark:text-[#f5efe9]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#356F76] dark:text-[#d99b52]"
                  aria-hidden="true"
                />
                <span>
                  <strong className="block text-[10px] uppercase tracking-wider text-[#63625A] dark:text-[#a6988a]">
                    Stage {idx + 1}
                  </strong>
                  {stage}
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-7">
            <Link
              href="/home"
              className="text-sm font-semibold text-[#B85D42] underline underline-offset-4 hover:text-[#9F4C34] dark:text-[#ecc086] dark:hover:text-[#faf6f1]"
            >
              Browse Available Items →
            </Link>
          </div>
        </RevealSection>
      </section>

      <PublicCtaBand
        heading="Ready to Try Antlers?"
        description="Browse available community items now, or sign in with Google to share your first listing."
        returnTo="/dashboard?intent=lend"
        bandClass="antlers-linen-band"
      />
    </div>
  );
}
