"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  CheckCircle2,
  Repeat2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ProtectedActionButton } from "@/components/shared/ProtectedActionButton";

const rotatingActions = [
  "Borrowing items.",
  "Lending items.",
  "Swapping items.",
  "Sharing resources.",
];

type PreviewMode = "borrow" | "lend" | "swap";

const previewFlows: Record<
  PreviewMode,
  {
    eyebrow: string;
    title: string;
    badge: string;
    steps: { step: string; title: string; detail: string; status: string }[];
  }
> = {
  borrow: {
    eyebrow: "Trusted Lifecycle",
    title: "Borrow & Return Flow",
    badge: "Dual-Verified",
    steps: [
      {
        step: "01",
        title: "Request & Approval",
        detail: "Lender reviews request & opens private borrow chat",
        status: "Approved",
      },
      {
        step: "02",
        title: "Dual Handover Confirmation",
        detail: "Both lender & borrower confirm item transfer",
        status: "Active",
      },
      {
        step: "03",
        title: "Clean Return & Relist",
        detail: "Dual return check marks item available again",
        status: "Returned",
      },
    ],
  },
  lend: {
    eyebrow: "Curated Sharing",
    title: "Lend Your Idle Gear",
    badge: "Moderated",
    steps: [
      {
        step: "01",
        title: "List in Under a Minute",
        detail: "Add photo, category, location & pickup preferences",
        status: "Pending",
      },
      {
        step: "02",
        title: "Community Moderation",
        detail: "Verified listings go live to trusted local members",
        status: "Live",
      },
      {
        step: "03",
        title: "Stay in Full Control",
        detail: "Approve requests, chat directly & toggle availability",
        status: "Protected",
      },
    ],
  },
  swap: {
    eyebrow: "Weekly Event",
    title: "Hidden Community Swap",
    badge: "Fair Match",
    steps: [
      {
        step: "01",
        title: "Private Submission",
        detail: "Submit 1 item — stays hidden until event launch",
        status: "Private",
      },
      {
        step: "02",
        title: "Circular Derangement",
        detail: "Zero self-matches; every participant gives & receives",
        status: "Assigned",
      },
      {
        step: "03",
        title: "Schedule & Confirm",
        detail: "Book handover time and log into your swap history",
        status: "Delivered",
      },
    ],
  },
};

export function LandingHero() {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<PreviewMode>("borrow");
  const activeFlow = previewFlows[mode];

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % rotatingActions.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="antlers-grid-bg relative flex min-h-screen flex-col justify-center overflow-hidden px-6 pb-20 pt-32 sm:px-8">
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/4 -z-10 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#d99b52]/10 blur-[140px]"
      />

      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-12">
        {/* Left: Core Antlers Brand Copy */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d99b52]/30 bg-[#d99b52]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#ecc086]">
            <Sparkles className="h-3.5 w-3.5" />
            Antlers 3.0 — Community Sharing Platform
          </div>

          <h1 className="mt-7 font-[family-name:var(--font-jakarta)] text-4xl font-semibold leading-[1.08] tracking-tight text-[#f5f3ee] sm:text-6xl lg:text-[4.1rem]">
            A Platform for
            <span className="mt-2 block min-h-[1.2em] text-[#d99b52]">
              <AnimatePresence mode="wait">
                <motion.span
                  key={rotatingActions[index]}
                  initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -18, filter: "blur(6px)" }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block"
                >
                  {rotatingActions[index]}
                </motion.span>
              </AnimatePresence>
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#a3b0aa] sm:text-lg">
            Borrow what you need, lend what sits idle, and join weekly hidden
            community swaps—backed by dual-confirmed handovers and direct
            real-time chat.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <ProtectedActionButton
              href="/dashboard?intent=borrow"
              variant="primary"
              className="px-7 py-3.5"
            >
              Start Borrowing
            </ProtectedActionButton>
            <ProtectedActionButton
              href="/dashboard?intent=lend"
              variant="outline"
              className="px-6 py-3.5"
            >
              List an Item
            </ProtectedActionButton>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-[#a3b0aa] transition hover:text-[#f5f3ee]"
            >
              Where Everything Begins
            </a>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs font-medium text-[#a3b0aa]">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#7ea384]" />
              Verified community members
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#d99b52]" />
              Dual-confirmed handovers & returns
            </span>
            <span className="inline-flex items-center gap-2">
              <Repeat2 className="h-4 w-4 text-[#7ea384]" />
              Zero-fee peer sharing
            </span>
          </div>
        </motion.div>

        {/* Right: Interactive Platform Flow Preview Card */}
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <div className="glass-panel relative rounded-3xl p-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
            {/* Mode switcher pills */}
            <div
              role="tablist"
              aria-label="Preview Antlers workflows"
              className="mb-5 inline-flex rounded-full border border-white/10 bg-[#0b100e]/70 p-1"
            >
              {(["borrow", "lend", "swap"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={mode === tab}
                  onClick={() => setMode(tab)}
                  className={`relative rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    mode === tab
                      ? "text-[#0b100e]"
                      : "text-[#a3b0aa] hover:text-[#f5f3ee]"
                  }`}
                >
                  {mode === tab ? (
                    <motion.span
                      layoutId="hero-preview-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#f5f3ee]"
                    />
                  ) : null}
                  <span className="relative z-10">{tab}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d99b52]">
                  {activeFlow.eyebrow}
                </p>
                <p className="mt-1 font-[family-name:var(--font-jakarta)] text-base font-semibold text-[#f5f3ee]">
                  {activeFlow.title}
                </p>
              </div>
              <span className="rounded-full border border-[#7ea384]/30 bg-[#7ea384]/10 px-3 py-1 text-xs font-medium text-[#7ea384]">
                {activeFlow.badge}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="mt-5 space-y-3"
              >
                {activeFlow.steps.map((row) => (
                  <div
                    key={row.step}
                    className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 transition hover:border-[#d99b52]/30 hover:bg-white/[0.05]"
                  >
                    <div className="flex gap-3.5">
                      <span className="mt-0.5 font-[family-name:var(--font-jakarta)] text-xs font-bold text-[#d99b52]">
                        {row.step}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#f5f3ee]">
                          {row.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#a3b0aa]">
                          {row.detail}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-[#f5f3ee]">
                      {row.status}
                    </span>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {/* Scroll cue */}
      <a
        href="#pillars"
        aria-label="Scroll to features"
        className="mx-auto mt-16 inline-flex flex-col items-center gap-2 text-xs font-medium tracking-widest text-[#a3b0aa] uppercase transition hover:text-[#f5f3ee]"
      >
        <span>Explore</span>
        <motion.span
          animate={{ y: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
        >
          <ArrowDown className="h-4 w-4 text-[#d99b52]" />
        </motion.span>
      </a>
    </section>
  );
}
