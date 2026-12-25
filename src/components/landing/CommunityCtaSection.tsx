"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { ProtectedActionButton } from "@/components/shared/ProtectedActionButton";

export function CommunityCtaSection() {
  return (
    <section id="community" className="px-6 pb-28 pt-8 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-4xl rounded-[2rem] border border-[#d99b52]/25 bg-gradient-to-b from-[#17201c] to-[#101714] px-8 py-16 text-center shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:px-14"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#d99b52]">
          Where Everything Begins
        </p>
        <h2 className="mt-4 font-[family-name:var(--font-jakarta)] text-3xl font-semibold tracking-tight text-[#f5f3ee] sm:text-5xl">
          Own less. Share more.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#a3b0aa]">
          Antlers 3.0 is being rebuilt from the ground up with verified Firebase
          accounts, real-time Firestore workflows, and modern community tools.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <ProtectedActionButton
            href="/dashboard?intent=swap"
            variant="primary"
            className="px-7 py-3.5"
          >
            Join the Weekly Swap
          </ProtectedActionButton>
          <a
            href="https://blog.antlers.click/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-[#f5f3ee] transition hover:border-[#d99b52]/60 hover:bg-white/[0.08]"
          >
            Read Community Blog
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </motion.div>
    </section>
  );
}
