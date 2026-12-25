import type { Metadata } from "next";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Gamepad2,
  Map,
  Puzzle,
  RefreshCw,
  TrendingUp,
  Trophy,
  Users,
  Wrench,
} from "lucide-react";
import { PublicCtaBand } from "@/components/public/PublicCtaBand";
import { PublicPageHero } from "@/components/public/PublicPageHero";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { RevealSection } from "@/lib/motion/RevealSection";

export const metadata: Metadata = {
  title: "Games",
  description:
    "Explore the Antlers Games Center—featuring the community Swap Game and upcoming interactive community experiences.",
};

interface AntlersGame {
  id: string;
  title: string;
  description: string;
  status: "available" | "coming-soon" | "maintenance";
  statusLabel: string;
  difficulty: "Easy" | "Medium" | "Hard";
  href?: string;
  icon: LucideIcon;
  features: string[];
}

/**
 * Preserved directly from original Antlers 2.0 GamesPage.tsx — zero fabricated stats.
 */
const ANTLERS_GAMES: AntlersGame[] = [
  {
    id: "swap-game",
    title: "Swap Game",
    description:
      "A fair, randomized item exchange system where members submit approved items and receive random assignments from other participants.",
    status: "available",
    statusLabel: "Available Now",
    difficulty: "Medium",
    href: "/swap-events",
    icon: RefreshCw,
    features: [
      "Item submission & moderation",
      "Hidden-participation random assignment",
      "Event-based swapping",
      "Delivery confirmation & tracking",
    ],
  },
  {
    id: "treasure-hunt",
    title: "Treasure Hunt",
    description:
      "Community-based treasure hunting game where members follow clues and participate in local community challenges.",
    status: "coming-soon",
    statusLabel: "Coming Soon",
    difficulty: "Easy",
    icon: Map,
    features: [
      "Interactive community maps",
      "Clue-based progression",
      "Community challenges",
    ],
  },
  {
    id: "puzzle-challenge",
    title: "Puzzle Challenge",
    description:
      "Collaborative puzzle solving with community-generated challenges and shared problem solving.",
    status: "coming-soon",
    statusLabel: "Coming Soon",
    difficulty: "Medium",
    icon: Puzzle,
    features: [
      "Community-created puzzles",
      "Multiple difficulty levels",
      "Team challenges",
    ],
  },
  {
    id: "resource-trader",
    title: "Resource Trader",
    description:
      "Strategic resource management and trading experience designed around circular sharing dynamics.",
    status: "maintenance",
    statusLabel: "Under Maintenance",
    difficulty: "Hard",
    icon: TrendingUp,
    features: [
      "Resource management simulation",
      "Trading strategies",
      "Community events",
    ],
  },
];

const HOW_TO_PLAY = [
  {
    step: "01",
    title: "Join the Community",
    description:
      "Sign in with your Google account to unlock participation across Antlers games and events.",
    icon: Users,
  },
  {
    step: "02",
    title: "Choose Your Game",
    description:
      "Start with the Swap Game or check back as upcoming community games launch.",
    icon: Gamepad2,
  },
  {
    step: "03",
    title: "Follow Event Rules",
    description:
      "Submit eligible items during open registration windows and coordinate handoffs cleanly.",
    icon: RefreshCw,
  },
  {
    step: "04",
    title: "Track Your Progress",
    description:
      "Follow assignments, deliveries, and completed exchanges right from your Dashboard.",
    icon: Trophy,
  },
];

export default function GamesPage() {
  return (
    <div className="min-h-dvh bg-[#120f0d] text-[#faf6f1]">
      <PublicPageHero
        eyebrow="Antlers Games Center"
        title="Community"
        accentWord="Games"
        description="Interactive community experiences built around generous sharing—starting with Antlers' signature hidden-participation Swap Game."
        imageSrc={ANTLERS_MEDIA.background2}
        imageAlt="Antlers community games center"
      />

      {/* Games Grid (Preserved from Antlers 2.0 GamesPage) */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {ANTLERS_GAMES.map((game) => {
            const Icon = game.icon;
            const isAvailable = game.status === "available";
            const isMaintenance = game.status === "maintenance";

            return (
              <article
                key={game.id}
                className="flex flex-col justify-between rounded-2xl border border-[#faf6f1]/12 bg-[#1a1411] p-7 shadow-xl transition-all duration-300 hover:border-[#d99b52]/35 sm:p-8"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#d99b52]/35 bg-[#d99b52]/12 text-[#ecc086]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                          isAvailable
                            ? "border border-[#7ea384]/40 bg-[#7ea384]/15 text-[#b5d6ba]"
                            : isMaintenance
                              ? "border border-[#c96a52]/40 bg-[#c96a52]/15 text-[#f0b4a4]"
                              : "border border-[#d99b52]/35 bg-[#d99b52]/12 text-[#ecc086]"
                        }`}
                      >
                        {isAvailable ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : isMaintenance ? (
                          <Wrench className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{game.statusLabel}</span>
                      </span>

                      <span className="rounded-full border border-[#faf6f1]/12 bg-[#16110e] px-2.5 py-1 text-[11px] font-medium text-[#cfc3b6]">
                        {game.difficulty}
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#faf6f1]">
                    {game.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#cfc3b6]">
                    {game.description}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-[#faf6f1]/8 pt-4">
                    {game.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-xs text-[#e9dfd6]/90"
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-[#d99b52]"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  {isAvailable && game.href ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href={game.href}
                        className="inline-flex items-center gap-2 rounded-full bg-[#d99b52] px-5 py-2.5 text-sm font-semibold text-[#120f0d] transition-colors hover:bg-[#ecc086]"
                      >
                        <span>View Swap Events</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/dashboard?intent=swap"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#faf6f1]/25 px-4 py-2.5 text-xs font-semibold text-[#faf6f1] transition-colors hover:border-[#d99b52] hover:bg-[#d99b52]/12"
                      >
                        <span>Open Swap Workspace</span>
                      </Link>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#faf6f1]/15 bg-[#16110e] px-4 py-2 text-xs font-semibold text-[#a6988a]">
                      {isMaintenance ? (
                        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{game.statusLabel}</span>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </RevealSection>

        {/* How to Play (Preserved from Antlers 2.0 GamesPage) */}
        <RevealSection className="mt-14 rounded-3xl border border-[#faf6f1]/10 bg-[#16110e] p-7 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#ecc086]">
            Getting Started
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#faf6f1] sm:text-3xl">
            How to Play
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_TO_PLAY.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-[#faf6f1]/10 bg-[#1a1411] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#d99b52]/30 bg-[#d99b52]/12 text-[#ecc086]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-[family-name:var(--font-montserrat)] text-[11px] font-bold tracking-[0.18em] text-[#a6988a]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#faf6f1]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#cfc3b6]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      <PublicCtaBand
        eyebrow="Swap Game"
        heading="Join the Next Community Exchange"
        description="Sign in with Google to participate in scheduled Swap Events or explore items shared on Discover."
        returnTo="/dashboard?intent=swap"
      />
    </div>
  );
}
