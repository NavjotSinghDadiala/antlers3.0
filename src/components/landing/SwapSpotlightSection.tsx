"use client";

import { motion } from "framer-motion";
import { CalendarClock, EyeOff, Shuffle, Sparkles } from "lucide-react";

const swapHighlights = [
  {
    icon: EyeOff,
    title: "Hidden Participation",
    description:
      "Submitted items stay private during registration—only the approved participant count is public.",
  },
  {
    icon: Shuffle,
    title: "Circular Fair Matching",
    description:
      "When the event launches, Antlers runs a circular derangement match so no one ever receives their own item.",
  },
  {
    icon: CalendarClock,
    title: "Scheduled Handover",
    description:
      "Coordinate a quick meeting link or campus meetup time and confirm delivery right inside the event.",
  },
];

export function SwapSpotlightSection() {
  return (
    <section id="swap-game" className="px-6 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="glass-panel relative overflow-hidden rounded-[2rem] p-8 sm:p-12 lg:p-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#d99b52]/15 blur-[110px]"
          />

          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#7ea384]/30 bg-[#7ea384]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#7ea384]">
                <Sparkles className="h-3.5 w-3.5" />
                Signature Feature
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-jakarta)] text-3xl font-semibold tracking-tight text-[#f5f3ee] sm:text-4xl">
                The Weekly Hidden Swap Game
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#a3b0aa]">
                Give one item you no longer use, and discover something
                unexpected from your community. Every cycle is curated, fair,
                and archived into your swap history.
              </p>
            </motion.div>

            <div className="space-y-4 lg:col-span-6">
              {swapHighlights.map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, x: 18 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.5, delay: i * 0.1 }}
                    className="flex gap-4 rounded-2xl border border-white/[0.08] bg-[#0b100e]/60 p-5"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#d99b52]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-[family-name:var(--font-jakarta)] text-base font-semibold text-[#f5f3ee]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#a3b0aa]">
                        {item.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
