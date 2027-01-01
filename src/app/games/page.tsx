import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Gamepad2,
  Gift,
  Map,
  Puzzle,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  Wrench,
} from "lucide-react";
import { MysteryGiftBox } from "@/components/mystery-box/MysteryGiftBox";
import { PublicCtaBand } from "@/components/public/PublicCtaBand";
import { PublicPageHero } from "@/components/public/PublicPageHero";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { getPublicMysteryBoxRounds } from "@/lib/mystery-box/rounds.server";
import { RevealSection } from "@/lib/motion/RevealSection";

export const dynamic = "force-dynamic";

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

export default async function GamesPage() {
  const mysteryRounds = await getPublicMysteryBoxRounds();
  const activeMysteryRound = mysteryRounds.find(
    (r) => r.status !== "COMPLETED" && r.status !== "CANCELLED"
  );

  return (
    <div className="antlers-lavender-band min-h-dvh">
      <PublicPageHero
        eyebrow="Antlers Games Center"
        title="Community"
        accentWord="Games"
        description="Interactive community experiences built around generous sharing—featuring Antlers' signature Mystery Box and Swap Game."
        imageSrc={ANTLERS_MEDIA.background2}
        lightImageSrc={ANTLERS_MEDIA.editorialSwapCelebration}
        imageAlt="Antlers community games center"
        palette="lavender"
      />

      {/* Atmospheric Photographic Body Backdrop for Mystery Box + Games Grid + How to Play */}
      <div className="relative overflow-hidden">
        <Image
          src={ANTLERS_MEDIA.editorialHeroSunlit}
          alt=""
          aria-hidden="true"
          fill
          loading="lazy"
          sizes="100vw"
          className="pointer-events-none object-cover object-center opacity-22 dark:hidden"
        />
        <Image
          src={ANTLERS_MEDIA.background2}
          alt=""
          aria-hidden="true"
          fill
          loading="lazy"
          sizes="100vw"
          className="pointer-events-none hidden object-cover object-center opacity-28 dark:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F3EFF9]/86 via-[#FAF0F0]/80 to-[#F8F5EF]/90 dark:from-[#0b0d1f]/86 dark:via-[#14122b]/82 dark:to-[#120f0d]/92"
        />

      {/* FEATURED EXPERIENCE: MYSTERY BOX — Lavender, Blush & Champagne Gold (Light) / Midnight Velvet & Gold (Dark) */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pt-14 sm:px-6 lg:px-10">
        <RevealSection className="relative overflow-hidden rounded-3xl border border-[#DDD3EE] bg-[radial-gradient(ellipse_at_top_right,#FAF0F0_0%,#F3EFF9_50%,#FBF5E4_100%)] p-7 shadow-[0_24px_60px_-18px_rgba(107,85,142,0.18)] dark:border-[#e8c574]/35 dark:bg-[radial-gradient(ellipse_at_top_right,#4b132a_0%,#171430_52%,#0b0d1f_100%)] dark:shadow-2xl sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#DDD3EE] bg-white/88 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#6B558E] dark:border-[#e8c574]/40 dark:bg-[#e8c574]/15 dark:text-[#f5dfb0]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Featured Experience</span>
                {activeMysteryRound ? (
                  <span className="rounded-full bg-[#6B558E] px-2 py-0.5 text-[10px] text-white dark:bg-[#a8243b] dark:text-[#fdf8f0]">
                    {activeMysteryRound.status.replace(/_/g, " ")}
                  </span>
                ) : null}
              </div>

              <h2 className="mt-4 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#34352F] dark:text-[#fdf8f0] sm:text-4xl">
                Mystery Box
              </h2>
              <p className="mt-1 font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.22em] text-[#9C5B60] dark:text-[#e8c574]">
                Give a little. Receive a surprise.
              </p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#63625A] dark:text-[#e6dce4]/90 sm:text-base">
                Contribute one approved item, enter a cryptographically fair
                Secret Santa-style random allocation, meet the community to
                exchange, and unlock your secret contributor only after
                confirmed receipt.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/games/mystery-box"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#6B558E] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-transform hover:scale-[1.02] hover:bg-[#574378] dark:bg-gradient-to-r dark:from-[#e8c574] dark:via-[#f5dfb0] dark:to-[#d99b52] dark:text-[#140a12] dark:shadow-lg"
                >
                  <Gift className="h-4 w-4" aria-hidden="true" />
                  <span>Enter Mystery Box</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {activeMysteryRound ? (
                  <Link
                    href={`/games/mystery-box/${activeMysteryRound.id}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#DDD3EE] bg-white px-5 py-2.5 text-xs font-semibold text-[#6B558E] hover:border-[#B8A8D2] hover:bg-[#F3EFF9] dark:border-[#f5dfb0]/30 dark:bg-transparent dark:text-[#fdf8f0] dark:hover:border-[#e8c574]"
                  >
                    <span>Open Active Round</span>
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="flex justify-center lg:col-span-5">
              <MysteryGiftBox size="md" />
            </div>
          </div>
        </RevealSection>
      </section>

      {/* Games Grid */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {ANTLERS_GAMES.map((game) => {
            const Icon = game.icon;
            const isAvailable = game.status === "available";
            const isMaintenance = game.status === "maintenance";

            return (
              <article
                key={game.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E8E8DF] bg-white p-7 shadow-[0_12px_32px_-16px_rgba(36,75,56,0.1)] transition-all duration-300 hover:border-[#A9BCA0] dark:border-[#faf6f1]/12 dark:bg-[#1a1411] dark:shadow-xl dark:hover:border-[#d99b52]/35 sm:p-8"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#DDD3EE] bg-[#F3EFF9] text-[#6B558E] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                          isAvailable
                            ? "border border-[#A9BCA0] bg-[#E9F1E7] text-[#244B38] dark:border-[#7ea384]/40 dark:bg-[#7ea384]/15 dark:text-[#b5d6ba]"
                            : isMaintenance
                              ? "border border-[#E5C2B8] bg-[#FCF0EC] text-[#9A402A] dark:border-[#c96a52]/40 dark:bg-[#c96a52]/15 dark:text-[#f0b4a4]"
                              : "border border-[#E8D8BE] bg-[#FAF4E8] text-[#8A5A20] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]"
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

                      <span className="rounded-full border border-[#E8E8DF] bg-[#F8F8F2] px-2.5 py-1 text-[11px] font-medium text-[#5B665E] dark:border-[#faf6f1]/12 dark:bg-[#16110e] dark:text-[#cfc3b6]">
                        {game.difficulty}
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#faf6f1]">
                    {game.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc3b6]">
                    {game.description}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-[#E8E8DF] pt-4 dark:border-[#faf6f1]/8">
                    {game.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-xs text-[#5B665E] dark:text-[#e9dfd6]/90"
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-[#244B38] dark:text-[#d99b52]"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  {isAvailable && game.href ? (
                    <Link
                      href={game.href}
                      className="inline-flex items-center gap-2 rounded-full bg-[#B85D42] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9F4C34] dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
                    >
                      <span>View Swap Events</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#E8E8DF] bg-[#F8F8F2] px-4 py-2 text-xs font-semibold text-[#737D74] dark:border-[#faf6f1]/15 dark:bg-[#16110e] dark:text-[#a6988a]">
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

        {/* How to Play */}
        <RevealSection className="mt-14 rounded-3xl border border-[#DCE8D8] bg-[#F8F8F2] p-7 shadow-xs dark:border-[#faf6f1]/10 dark:bg-[#16110e] sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#687C50] dark:text-[#ecc086]">
            Getting Started
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#faf6f1] sm:text-3xl">
            How to Play
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_TO_PLAY.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-[#E8E8DF] bg-white p-5 dark:border-[#faf6f1]/10 dark:bg-[#1a1411]"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE8D8] bg-[#E9F1E7] text-[#244B38] dark:border-[#d99b52]/30 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-[family-name:var(--font-montserrat)] text-[11px] font-bold tracking-[0.18em] text-[#737D74] dark:text-[#a6988a]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#29332D] dark:text-[#faf6f1]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5B665E] dark:text-[#cfc3b6]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>
      </div>

      <PublicCtaBand
        eyebrow="Antlers Games"
        heading="Join the Next Community Exchange"
        description="Sign in with Google to participate in Mystery Box rounds and scheduled Swap Events."
        returnTo="/games/mystery-box"
        primaryCtaLabel="Enter Mystery Box"
        primaryCtaHref="/games/mystery-box"
      />
    </div>
  );
}
