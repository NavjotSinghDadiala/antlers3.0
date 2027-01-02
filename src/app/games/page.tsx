import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  CheckCircle2,
  Gamepad2,
  Gift,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { MysteryGiftBox } from "@/components/mystery-box/MysteryGiftBox";
import { PublicPageHero } from "@/components/public/PublicPageHero";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { getPublicMysteryBoxRounds } from "@/lib/mystery-box/rounds.server";
import { RevealSection } from "@/lib/motion/RevealSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Games",
  description:
    "Explore the Antlers Games Center—featuring Mystery Box and the community Swap Game.",
};

interface AntlersGame {
  id: string;
  title: string;
  description: string;
  statusLabel: string;
  difficulty: string;
  href: string;
  icon: LucideIcon;
  features: string[];
}

const ANTLERS_GAMES: AntlersGame[] = [
  {
    id: "swap-game",
    title: "Swap Game",
    description:
      "A fair, randomized item exchange system where members submit approved items and receive random assignments from other participants.",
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
];

const HOW_TO_PLAY = [
  {
    step: "01",
    title: "Join the Community",
    description:
      "Sign in with your Google account to unlock participation across Antlers games and events.",
    icon: Users,
    cardTone:
      "border-[#BDA9D4]/55 bg-[#F6F1FA] dark:border-[#BDA9D4]/22 dark:bg-[#231936]",
    iconTone:
      "border-[#BDA9D4]/65 bg-[#EBE2F5] text-[#39234D] dark:border-[#BDA9D4]/30 dark:bg-[#39234D]/80 dark:text-[#BDA9D4]",
  },
  {
    step: "02",
    title: "Choose Your Game",
    description:
      "Pick between the Mystery Box exchange and scheduled community Swap Game rounds.",
    icon: Gamepad2,
    cardTone:
      "border-[#B78A50]/40 bg-[#FAF4EA] dark:border-[#B78A50]/28 dark:bg-[#281E17]",
    iconTone:
      "border-[#B78A50]/50 bg-[#F2E6D3] text-[#8A612D] dark:border-[#B78A50]/35 dark:bg-[#B78A50]/18 dark:text-[#E9DDCE]",
  },
  {
    step: "03",
    title: "Follow Event Rules",
    description:
      "Submit eligible items during open registration windows and coordinate handoffs cleanly.",
    icon: RefreshCw,
    cardTone:
      "border-[#344A43]/28 bg-[#EFF4F1] dark:border-[#85805C]/30 dark:bg-[#1E2723]",
    iconTone:
      "border-[#344A43]/35 bg-[#DDE9E3] text-[#344A43] dark:border-[#85805C]/35 dark:bg-[#344A43]/55 dark:text-[#D3E3DC]",
  },
  {
    step: "04",
    title: "Track Your Progress",
    description:
      "Follow assignments, deliveries, and completed exchanges right from your Dashboard.",
    icon: Trophy,
    cardTone:
      "border-[#814C3D]/32 bg-[#F9F0EC] dark:border-[#814C3D]/35 dark:bg-[#2B1B17]",
    iconTone:
      "border-[#814C3D]/40 bg-[#F1DED7] text-[#814C3D] dark:border-[#814C3D]/40 dark:bg-[#814C3D]/30 dark:text-[#F0C9BC]",
  },
];

export default async function GamesPage() {
  const mysteryRounds = await getPublicMysteryBoxRounds();
  const activeMysteryRound = mysteryRounds.find(
    (r) => r.status !== "COMPLETED" && r.status !== "CANCELLED"
  );

  return (
    <div className="antlers-games-theme min-h-dvh">
      <PublicPageHero
        eyebrow="Antlers Games Center"
        title="Community"
        accentWord="Games"
        description="Interactive community experiences built around generous sharing—featuring Antlers' signature Mystery Box and Swap Game."
        imageSrc={ANTLERS_MEDIA.background2}
        lightImageSrc={ANTLERS_MEDIA.whiteBg2}
        imageAlt="Antlers community games center"
        palette="lavender"
      />

      {/* Multi-Tonal Editorial Body: Midnight Plum · Deep Aubergine · Deep Espresso · Antique Gold */}
      <div className="relative overflow-hidden">
        <Image
          src={ANTLERS_MEDIA.whiteBg1}
          alt=""
          aria-hidden="true"
          fill
          loading="lazy"
          sizes="100vw"
          className="pointer-events-none object-cover object-center opacity-50 contrast-[1.04] saturate-[1.04] dark:hidden"
        />
        <Image
          src={ANTLERS_MEDIA.background2}
          alt=""
          aria-hidden="true"
          fill
          loading="lazy"
          sizes="100vw"
          className="pointer-events-none hidden object-cover object-center opacity-22 dark:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF6F0]/68 via-[#F6F0F8]/56 to-[#F2E9DC]/76 dark:from-[#171126]/86 dark:via-[#221633]/82 dark:to-[#211711]/92"
        />

        {/* 1. FEATURED EXPERIENCE: MYSTERY BOX — Royal Community (Deep Aubergine + Midnight Plum + Soft Lavender + Antique Gold) */}
        <section className="relative z-10 mx-auto max-w-6xl px-4 pt-14 sm:px-6 lg:px-10">
          <RevealSection className="relative overflow-hidden rounded-[32px] border border-[#72548B]/45 bg-[radial-gradient(ellipse_at_top_right,#51326E_0%,#39234D_42%,#171126_100%)] p-7 text-[#E9DDCE] shadow-[0_28px_64px_-20px_rgba(23,17,38,0.45)] dark:border-[#BDA9D4]/28 sm:p-10 lg:p-12">
            {/* Restrained antique-gold & lavender ambient glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#B78A50]/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-[#72548B]/28 blur-3xl"
            />

            <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#BDA9D4]/35 bg-[#171126]/55 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#BDA9D4] backdrop-blur-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#B78A50]" aria-hidden="true" />
                  <span>Featured Experience</span>
                  {activeMysteryRound ? (
                    <span className="rounded-full bg-[#B78A50] px-2 py-0.5 text-[10px] font-bold text-[#211711]">
                      {activeMysteryRound.status.replace(/_/g, " ")}
                    </span>
                  ) : null}
                </div>

                <h2 className="mt-4 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#E9DDCE] sm:text-4xl lg:text-[42px]">
                  Mystery Box
                </h2>
                <p className="mt-1 font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.22em] text-[#D8B47D]">
                  Give a little. Receive a surprise.
                </p>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#D8CCE2] sm:text-base">
                  Contribute one approved item, enter a cryptographically fair
                  Secret Santa-style random allocation, meet the community to
                  exchange, and unlock your secret contributor only after
                  confirmed receipt.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/games/mystery-box"
                    className="antlers-btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B78A50] px-6 py-2.5 text-sm font-bold text-[#211711] shadow-md hover:bg-[#C99B60]"
                  >
                    <Gift className="h-4 w-4" aria-hidden="true" />
                    <span>Enter Mystery Box</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  {activeMysteryRound ? (
                    <Link
                      href={`/games/mystery-box/${activeMysteryRound.id}`}
                      className="antlers-btn-outline-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#BDA9D4]/40 bg-[#39234D]/60 px-5 py-2.5 text-xs font-semibold text-[#E9DDCE] hover:border-[#B78A50] hover:bg-[#39234D]"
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

        {/* 2. SWAP GAME CARD — Espresso, Walnut & Antique Gold paired with Soft Lavender & Forest Sage */}
        <section className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-10 lg:py-16">
          <RevealSection className="grid grid-cols-1 gap-6">
            {ANTLERS_GAMES.map((game) => {
              const Icon = game.icon;

              return (
                <article
                  key={game.id}
                  className="grid grid-cols-1 items-center gap-8 rounded-[30px] border border-[#E5D9CC] bg-[#FAF6F0]/95 p-7 shadow-[0_18px_44px_-18px_rgba(33,23,17,0.16)] transition-all duration-300 hover:border-[#B78A50]/65 dark:border-[#B78A50]/25 dark:bg-gradient-to-br dark:from-[#211711] dark:via-[#2A1D17] dark:to-[#22162E] dark:shadow-2xl dark:hover:border-[#BDA9D4]/45 sm:p-9 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#BDA9D4]/55 bg-[#F2EBF9] text-[#39234D] dark:border-[#BDA9D4]/30 dark:bg-[#39234D]/60 dark:text-[#BDA9D4]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-full border border-[#344A43]/30 bg-[#E6F0EC] px-3 py-1 text-[11px] font-semibold text-[#344A43] dark:border-[#85805C]/40 dark:bg-[#344A43]/55 dark:text-[#D5E6DF]">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>{game.statusLabel}</span>
                      </span>

                      <span className="rounded-full border border-[#E5D9CC] bg-[#F2E9DC] px-2.5 py-1 text-[11px] font-medium text-[#51372D] dark:border-[#B78A50]/25 dark:bg-[#38261E] dark:text-[#E9DDCE]">
                        {game.difficulty}
                      </span>
                    </div>

                    <h2 className="mt-5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#211711] dark:text-[#E9DDCE] sm:text-3xl">
                      {game.title}
                    </h2>
                    <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#51372D] dark:text-[#D2C4D8] sm:text-base">
                      {game.description}
                    </p>

                    <div className="mt-6">
                      <Link
                        href={game.href}
                        className="antlers-btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#39234D] px-6 py-2.5 text-sm font-semibold text-[#E9DDCE] hover:bg-[#4C2F66] dark:bg-[#C08045] dark:text-[#211711] dark:hover:bg-[#D19256]"
                      >
                        <span>View Swap Events</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  <ul className="space-y-2.5 rounded-2xl border border-[#E5D9CC] bg-[#F2E9DC]/75 p-5 dark:border-[#BDA9D4]/15 dark:bg-[#171126]/65 lg:col-span-5">
                    {game.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2.5 text-xs font-medium text-[#38261E] dark:text-[#E9DDCE] sm:text-sm"
                      >
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#72548B] dark:text-[#B78A50]"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </RevealSection>

          {/* 3. HOW TO PLAY — Restrained Multi-Tonal Editorial Step Cards */}
          <RevealSection className="mt-14 rounded-[30px] border border-[#E5D9CC] bg-[#FAF6F0]/95 p-7 shadow-xs dark:border-[#BDA9D4]/20 dark:bg-[#1C142B]/92 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#72548B] dark:text-[#B78A50]">
              Getting Started
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#211711] dark:text-[#E9DDCE] sm:text-3xl">
              How to Play
            </h2>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_TO_PLAY.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className={`rounded-2xl border p-5 transition-transform duration-200 hover:-translate-y-0.5 ${item.cardTone}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border ${item.iconTone}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-[family-name:var(--font-montserrat)] text-[11px] font-bold tracking-[0.18em] text-[#51372D]/75 dark:text-[#BDA9D4]/80">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#211711] dark:text-[#E9DDCE]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#51372D] dark:text-[#CFC3D8]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </RevealSection>
        </section>

        {/* 4. CLOSING CTA BAND — Midnight Editorial (Deep Espresso + Midnight Plum + Antique Gold + Champagne) */}
        <section className="relative z-10 px-4 pb-20 pt-4 sm:px-6 lg:px-10">
          <RevealSection className="relative mx-auto max-w-5xl overflow-hidden rounded-[32px] border border-[#B78A50]/35 bg-gradient-to-br from-[#211711] via-[#2B1B2E] to-[#171126] p-8 text-center text-[#E9DDCE] shadow-[0_26px_60px_-20px_rgba(23,17,38,0.48)] sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 rounded-full bg-[#B78A50]/18 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-[#72548B]/24 blur-3xl"
            />
            <div className="relative z-10">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#B78A50]">
                Antlers Games
              </p>
              <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#E9DDCE] sm:text-4xl">
                Join the Next Community Exchange
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#D8CCE2] sm:text-base">
                Participate in live Mystery Box rounds and scheduled community
                Swap Events.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/games/mystery-box"
                  className="antlers-btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B78A50] px-6 py-3 text-sm font-bold text-[#211711] shadow-md hover:bg-[#C99B60]"
                >
                  <Gift className="h-4 w-4" aria-hidden="true" />
                  <span>Enter Mystery Box</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/swap-events"
                  className="antlers-btn-outline-interactive inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#BDA9D4]/40 bg-[#39234D]/55 px-6 py-3 text-sm font-semibold text-[#E9DDCE] hover:border-[#B78A50] hover:bg-[#39234D]"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>View Swap Events</span>
                </Link>
              </div>
            </div>
          </RevealSection>
        </section>
      </div>
    </div>
  );
}
