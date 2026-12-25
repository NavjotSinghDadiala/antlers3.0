"use client";

import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  Handshake,
  MessageSquareText,
  PackageCheck,
} from "lucide-react";

const pillars = [
  {
    icon: Handshake,
    eyebrow: "Lend & Borrow",
    title: "Share what you own, borrow what you need",
    description:
      "Cameras, tools, musical instruments, event gear, and books—moderated community listings keep quality high and ownership transparent.",
    accent: "text-[#d99b52]",
  },
  {
    icon: PackageCheck,
    eyebrow: "Accountable Returns",
    title: "Dual-confirmed handovers and returns",
    description:
      "Every borrow transitions through clear states—Pending, Approved, Active, Return Initiated, Returned—only advancing when both parties confirm.",
    accent: "text-[#7ea384]",
  },
  {
    icon: ArrowLeftRight,
    eyebrow: "Hidden Swap Game",
    title: "Weekly curated community item swaps",
    description:
      "Submit one item privately to the weekly event. Once approved, Antlers runs a fair circular match so everyone gives and receives something new.",
    accent: "text-[#d99b52]",
  },
  {
    icon: MessageSquareText,
    eyebrow: "Direct Coordination",
    title: "Transaction-scoped real-time chat",
    description:
      "The moment a borrow is approved, a private conversation opens between borrower and lender to coordinate pickup and return effortlessly.",
    accent: "text-[#7ea384]",
  },
];

export function PillarsSection() {
  return (
    <section id="pillars" className="relative px-6 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d99b52]">
            What We Offer
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-jakarta)] text-3xl font-semibold tracking-tight text-[#f5f3ee] sm:text-4xl">
            Built for real-world trust, not endless clutter.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#a3b0aa]">
            Antlers 3.0 keeps the original spirit of community sharing while
            rebuilding every workflow for clarity, security, and speed.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {pillars.map((pillar, i) => {
            const Icon = pillar.icon;
            return (
              <motion.article
                key={pillar.title}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, delay: i * 0.08 }}
                className="glass-panel group rounded-3xl p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#d99b52]/35"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] ${pillar.accent} transition-transform duration-300 group-hover:scale-105`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-[#a3b0aa]">
                  {pillar.eyebrow}
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-jakarta)] text-xl font-semibold text-[#f5f3ee]">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#a3b0aa]">
                  {pillar.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
