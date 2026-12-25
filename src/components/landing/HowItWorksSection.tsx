"use client";

import { motion } from "framer-motion";

const steps = [
  {
    number: "01",
    title: "Continue with Google",
    description:
      "Join in one tap with your verified Google account—no passwords to remember, no forms to fill out, and instant profile setup.",
  },
  {
    number: "02",
    title: "Browse or list shared items",
    description:
      "Explore approved items nearby or submit an item you are willing to lend. Admin moderation ensures listings stay safe and accurate.",
  },
  {
    number: "03",
    title: "Coordinate & confirm handover",
    description:
      "Once approved, use the built-in borrow chat to arrange pickup. Both lender and borrower confirm handover before the borrow goes active.",
  },
  {
    number: "04",
    title: "Return safely or join a swap",
    description:
      "Request return when you're done—dual confirmation automatically re-lists the item so someone else in the community can reuse it.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-y border-white/[0.06] bg-[#0e1512] px-6 py-24 sm:px-8 sm:py-32"
    >
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7ea384]">
            How Antlers Works
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-jakarta)] text-3xl font-semibold tracking-tight text-[#f5f3ee] sm:text-4xl">
            Four deliberate steps from discovery to return
          </h2>
        </motion.div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              className="relative flex flex-col rounded-3xl border border-white/[0.08] bg-[#121a17] p-6"
            >
              <span className="font-[family-name:var(--font-jakarta)] text-3xl font-bold text-[#d99b52]/80">
                {step.number}
              </span>
              <h3 className="mt-5 font-[family-name:var(--font-jakarta)] text-lg font-semibold text-[#f5f3ee]">
                {step.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#a3b0aa]">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
