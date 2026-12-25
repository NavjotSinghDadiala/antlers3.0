import type { Metadata } from "next";
import Link from "next/link";
import { HeartHandshake, MessageCircle, Shield, Users } from "lucide-react";
import { PublicCtaBand } from "@/components/public/PublicCtaBand";
import { PublicPageHero } from "@/components/public/PublicPageHero";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { RevealSection } from "@/lib/motion/RevealSection";

export const metadata: Metadata = {
  title: "Community",
  description:
    "Discover the Antlers community—built around trust, generosity, and responsible local sharing.",
};

const COMMUNITY_PRINCIPLES = [
  {
    title: "Care for Shared Items",
    description:
      "Treat every borrowed item as if it were your own and return it clean, complete, and on time.",
    icon: HeartHandshake,
  },
  {
    title: "Verified Real People",
    description:
      "Participation is backed by verified Google Sign-In and clear owner/borrower accountability—never anonymous accounts.",
    icon: Shield,
  },
  {
    title: "Respectful Communication",
    description:
      "Use in-app messages to agree clearly on pickup windows, item condition, and return expectations.",
    icon: MessageCircle,
  },
];

export default function CommunityPage() {
  return (
    <div className="min-h-dvh bg-[#120f0d] text-[#faf6f1]">
      <PublicPageHero
        eyebrow="Antlers Community"
        title="People First,"
        accentWord="Always"
        description="Antlers is built around neighbors and peers who believe useful things are meant to be shared, not left collecting dust."
        imageSrc={ANTLERS_MEDIA.background1}
        imageAlt="Antlers community atmosphere"
      />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        {/* Community Principles */}
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {COMMUNITY_PRINCIPLES.map((principle) => {
            const Icon = principle.icon;
            return (
              <article
                key={principle.title}
                className="rounded-2xl border border-[#faf6f1]/12 bg-[#1a1411] p-7 shadow-lg"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#d99b52]/35 bg-[#d99b52]/12 text-[#ecc086]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#faf6f1]">
                  {principle.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#cfc3b6]">
                  {principle.description}
                </p>
              </article>
            );
          })}
        </RevealSection>

        {/* Honest Real-Data Community Activity Empty State (Zero Fake Posts / Stats) */}
        <RevealSection className="mt-14 rounded-3xl border border-[#faf6f1]/12 bg-[#16110e] p-8 text-center shadow-xl sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#d99b52]/35 bg-[#d99b52]/12 text-[#ecc086]">
            <Users className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.22em] text-[#ecc086]">
            Community Board
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#faf6f1] sm:text-3xl">
            Community Updates Will Appear Here
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#cfc3b6]">
            Antlers never displays fabricated posts, fake member counts, or
            placeholder testimonials. Member discussions and announcements are
            available to signed-in members once community threads are active.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/swap-events"
              className="rounded-full border border-[#d99b52]/45 bg-[#d99b52]/15 px-6 py-2.5 text-sm font-semibold text-[#ecc086] transition-colors hover:bg-[#d99b52] hover:text-[#120f0d]"
            >
              View Swap Events
            </Link>
            <Link
              href="/blog"
              className="rounded-full border border-[#faf6f1]/20 px-6 py-2.5 text-sm font-semibold text-[#faf6f1] transition-colors hover:bg-[#faf6f1]/10"
            >
              Visit Antlers Blog
            </Link>
          </div>
        </RevealSection>
      </section>

      <PublicCtaBand
        heading="Be Part of the First Wave"
        description="Sign in with Google to join Antlers, share items, and help shape the community."
        returnTo="/dashboard"
      />
    </div>
  );
}
