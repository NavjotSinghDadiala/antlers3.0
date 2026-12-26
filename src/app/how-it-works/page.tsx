import type { Metadata } from "next";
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
  },
  {
    number: "02",
    title: "Browse Shared Items on Discover",
    description:
      "Search and filter approved community listings by category and type (Lend or Donate) on the Home discovery page.",
    icon: Compass,
  },
  {
    number: "03",
    title: "Request to Borrow or Join a Swap",
    description:
      "Send a clear borrow request to the item owner, or submit an eligible item during an open community swap event.",
    icon: HandHelping,
  },
  {
    number: "04",
    title: "Coordinate Pickup with In-App Chat",
    description:
      "Once approved, use transaction-scoped chat to agree on a convenient pickup time and meeting spot, with two-sided handover confirmation.",
    icon: MessageSquare,
  },
  {
    number: "05",
    title: "Return Safely for the Next Member",
    description:
      "Initiate a return when you are done and confirm handoff together so items stay in circulation across the community.",
    icon: RotateCcw,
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
        imageAlt="How Antlers community sharing works"
      />

      {/* Five-Step Journey */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <div className="space-y-5">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <RevealSection key={step.number} delay={index * 0.04}>
                <article className="flex flex-col gap-5 rounded-2xl border border-[#E8E8DF] bg-white p-6 shadow-[0_10px_28px_-14px_rgba(36,75,56,0.1)] transition-colors hover:border-[#A9BCA0] dark:border-[#faf6f1]/12 dark:bg-[#1a1411] dark:shadow-lg dark:hover:border-[#d99b52]/35 sm:flex-row sm:items-start sm:p-7">
                  <div className="flex items-center gap-3 sm:flex-col sm:items-center">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#DCE8D8] bg-[#E9F1E7] text-[#244B38] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-[family-name:var(--font-montserrat)] text-xs font-bold tracking-[0.2em] text-[#737D74] dark:text-[#a6988a]">
                      STEP {step.number}
                    </span>
                  </div>

                  <div className="flex-1">
                    <h2 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#29332D] dark:text-[#faf6f1] sm:text-2xl">
                      {step.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6] sm:text-base">
                      {step.description}
                    </p>
                  </div>
                </article>
              </RevealSection>
            );
          })}
        </div>

        {/* Preserved Borrow & Return State Machine Summary */}
        <RevealSection className="mt-14 rounded-3xl border border-[#DCE8D8] bg-[#F8F8F2] p-7 shadow-xs dark:border-[#d99b52]/22 dark:bg-[#16110e] sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#687C50] dark:text-[#ecc086]">
            Two-Sided Accountability
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#faf6f1] sm:text-3xl">
            Borrow &amp; Return Lifecycle
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6]">
            Both borrower and lender confirm each physical handoff so there is
            never ambiguity about where an item is.
          </p>

          <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {BORROW_LIFECYCLE.map((stage, idx) => (
              <li
                key={stage}
                className="flex items-start gap-2.5 rounded-xl border border-[#E8E8DF] bg-white p-3.5 text-xs font-medium text-[#29332D] dark:border-[#faf6f1]/10 dark:bg-[#1a1411] dark:text-[#f5efe9]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#244B38] dark:text-[#d99b52]"
                  aria-hidden="true"
                />
                <span>
                  <strong className="block text-[10px] uppercase tracking-wider text-[#737D74] dark:text-[#a6988a]">
                    Stage {idx + 1}
                  </strong>
                  {stage}
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-7">
            <Link
              href="/what-we-offer"
              className="text-sm font-semibold text-[#244B38] underline underline-offset-4 hover:text-[#315C43] dark:text-[#ecc086] dark:hover:text-[#faf6f1]"
            >
              Read more about What We Offer →
            </Link>
          </div>
        </RevealSection>
      </section>

      <PublicCtaBand
        heading="Ready to Try Antlers?"
        description="Browse available community items now, or sign in with Google to share your first listing."
        returnTo="/dashboard?intent=lend"
      />
    </div>
  );
}
