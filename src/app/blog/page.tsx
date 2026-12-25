import type { Metadata } from "next";
import { ArrowUpRight, BookOpen, Compass, Sparkles } from "lucide-react";
import { PublicCtaBand } from "@/components/public/PublicCtaBand";
import { PublicPageHero } from "@/components/public/PublicPageHero";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { RevealSection } from "@/lib/motion/RevealSection";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Read platform updates, sharing guides, and community spotlights from Antlers.",
};

const BLOG_THEMES = [
  {
    title: "Platform Updates",
    description:
      "Release notes, architectural milestones, and new community sharing features.",
    icon: Sparkles,
  },
  {
    title: "Tips & Guides",
    description:
      "Practical advice on lending responsibly, photographing listings, and smooth handoffs.",
    icon: Compass,
  },
  {
    title: "Community Spotlight",
    description:
      "Stories and reflections from real Antlers sharing circles and swap events.",
    icon: BookOpen,
  },
];

export default function BlogPage() {
  return (
    <div className="min-h-dvh bg-[#120f0d] text-[#faf6f1]">
      <PublicPageHero
        eyebrow="Antlers Journal"
        title="Stories &"
        accentWord="Updates"
        description="Platform updates, practical sharing guides, and community spotlights from the Antlers team."
        imageSrc={ANTLERS_MEDIA.footer}
        imageAlt="Antlers blog and journal"
        actions={
          <a
            href="https://blog.antlers.click/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#d99b52] px-6 py-3 text-sm font-semibold text-[#120f0d] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ecc086]"
          >
            <span>Open blog.antlers.click</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        }
      />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        {/* Preserved Antlers 2.0 Blog Pillars */}
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {BLOG_THEMES.map((theme) => {
            const Icon = theme.icon;
            return (
              <article
                key={theme.title}
                className="rounded-2xl border border-[#faf6f1]/12 bg-[#1a1411] p-7 shadow-lg"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#d99b52]/35 bg-[#d99b52]/12 text-[#ecc086]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#faf6f1]">
                  {theme.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#cfc3b6]">
                  {theme.description}
                </p>
              </article>
            );
          })}
        </RevealSection>

        {/* Honest Empty State for In-App Articles (Zero Fabricated Posts) */}
        <RevealSection className="mt-12 rounded-3xl border border-[#faf6f1]/12 bg-[#16110e] p-8 text-center shadow-xl sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#ecc086]">
            Published Articles
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#faf6f1] sm:text-3xl">
            Read Full Posts on the Official Antlers Blog
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#cfc3b6]">
            Antlers publishes editorial posts and announcements at{" "}
            <a
              href="https://blog.antlers.click/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#ecc086] underline underline-offset-2 hover:text-[#faf6f1]"
            >
              blog.antlers.click
            </a>
            . No placeholder or fabricated articles are shown here.
          </p>
        </RevealSection>
      </section>

      <PublicCtaBand
        heading="Explore the Antlers Collection"
        description="Return to the live item discovery page or sign in with Google to participate."
        returnTo="/home"
      />
    </div>
  );
}
