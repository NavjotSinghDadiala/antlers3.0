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
    card: "border-[#EDD1D2] bg-white dark:border-[#faf6f1]/12 dark:bg-[#1a1411]",
    iconBox: "border-[#EDD1D2] bg-[#FAF0F0] text-[#9C5B60] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
  },
  {
    title: "Verified Real People",
    description:
      "Participation is backed by verified Google Sign-In and clear owner/borrower accountability—never anonymous accounts.",
    icon: Shield,
    card: "border-[#D4DFCC] bg-white dark:border-[#faf6f1]/12 dark:bg-[#1a1411]",
    iconBox: "border-[#D4DFCC] bg-[#EFF4EB] text-[#435739] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
  },
  {
    title: "Respectful Communication",
    description:
      "Use in-app messages to agree clearly on pickup windows, item condition, and return expectations.",
    icon: MessageCircle,
    card: "border-[#CBE2E5] bg-white dark:border-[#faf6f1]/12 dark:bg-[#1a1411]",
    iconBox: "border-[#CBE2E5] bg-[#ECF5F6] text-[#356F76] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]",
  },
];

export default function CommunityPage() {
  return (
    <div className="antlers-blush-band min-h-dvh">
      <PublicPageHero
        eyebrow="Antlers Community"
        title="People First,"
        accentWord="Always"
        description="Antlers is built around neighbors and peers who believe useful things are meant to be shared, not left collecting dust."
        imageSrc={ANTLERS_MEDIA.background1}
        lightImageSrc={ANTLERS_MEDIA.editorialCommunityTable}
        imageAlt="Neighbors sharing books and stoneware across a sunlit table"
        palette="blush"
      />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        {/* Community Principles */}
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {COMMUNITY_PRINCIPLES.map((principle) => {
            const Icon = principle.icon;
            return (
              <article
                key={principle.title}
                className={`rounded-2xl border p-7 shadow-[0_12px_32px_-16px_rgba(156,91,96,0.12)] dark:shadow-lg ${principle.card}`}
              >
                <span
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${principle.iconBox}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#34352F] dark:text-[#faf6f1]">
                  {principle.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6]">
                  {principle.description}
                </p>
              </article>
            );
          })}
        </RevealSection>

        {/* Honest Real-Data Community Activity Empty State */}
        <RevealSection className="mt-14 rounded-3xl border border-[#F0CBBF] bg-white/92 p-8 text-center shadow-[0_18px_46px_-18px_rgba(184,93,66,0.12)] dark:border-[#faf6f1]/12 dark:bg-[#16110e] dark:shadow-xl sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#EDD1D2] bg-[#FAF0F0] text-[#9C5B60] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
            <Users className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.22em] text-[#9C5B60] dark:text-[#ecc086]">
            Community Board
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1] sm:text-3xl">
            Community Updates Will Appear Here
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6]">
            Antlers never displays fabricated posts, fake member counts, or
            placeholder testimonials. Member discussions and announcements are
            available to signed-in members once community threads are active.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/swap-events"
              className="rounded-full bg-[#B85D42] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9F4C34] dark:border dark:border-[#d99b52]/45 dark:bg-[#d99b52]/15 dark:text-[#ecc086] dark:hover:bg-[#d99b52] dark:hover:text-[#120f0d]"
            >
              View Swap Events
            </Link>
            <Link
              href="/blog"
              className="rounded-full border border-[#EDD1D2] bg-[#FAF0F0] px-6 py-2.5 text-sm font-semibold text-[#9C5B60] transition-colors hover:bg-white dark:border-[#faf6f1]/20 dark:bg-transparent dark:text-[#faf6f1] dark:hover:bg-[#faf6f1]/10"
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
        bandClass="antlers-linen-band"
      />
    </div>
  );
}
