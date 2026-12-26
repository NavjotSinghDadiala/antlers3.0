"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Gift,
  HeartHandshake,
  Lock,
  MapPin,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Users,
} from "lucide-react";
import { MysteryGiftBox } from "@/components/mystery-box/MysteryGiftBox";
import type { MysteryBoxRound } from "@/types/mystery-box";

const STORY_STEPS = [
  {
    num: "01",
    title: "Join the surprise",
    subtitle: "Reserve your seat in an open Mystery Box round",
    body: "Sign in with Google and enter an active community round before registration closes. No fees, no shopping—just curiosity and generosity.",
    icon: Sparkles,
  },
  {
    num: "02",
    title: "Bring something to the community",
    subtitle: "Contribute one thoughtful item for approval",
    body: "Upload photographs and share the story of one item you'd love someone else to enjoy. Every submission is reviewed by Antlers admins before entering the pool.",
    icon: Gift,
  },
  {
    num: "03",
    title: "Let the mystery begin",
    subtitle: "Cryptographically fair random allocation",
    body: "Once the round locks, our server-side derangement engine assigns every eligible participant one approved item from someone else—never your own.",
    icon: Shuffle,
  },
  {
    num: "04",
    title: "Discover your mystery",
    subtitle: "Unbox what's waiting for you—contributor kept secret",
    body: "Open your animated Mystery Box to see the photographs and description of your allocated item while the contributor's identity remains completely secret.",
    icon: Lock,
  },
  {
    num: "05",
    title: "Meet and exchange",
    subtitle: "Gather at the community meetup desk",
    body: "Drop off your contributed item for anonymous tagging, verify your identity with the Antlers host, and pick up your assigned mystery item in person.",
    icon: MapPin,
  },
  {
    num: "06",
    title: "Reveal the secret",
    subtitle: "Confirm receipt to discover who gifted your item",
    body: "Tap Confirm Receipt in Antlers once the item is in your hands. Only then is the secret contributor's name unlocked to celebrate the exchange.",
    icon: HeartHandshake,
  },
];

const SPECIAL_PILLARS = [
  {
    title: "Zero-Money Generosity",
    description:
      "Built around meaningful items you already own and want to pass forward—never a shopping or price-tag contest.",
    icon: Gift,
  },
  {
    title: "Mathematically Fair",
    description:
      "Cryptographically secure CSPRNG derangement guarantees every participant receives exactly one item from someone else.",
    icon: Shuffle,
  },
  {
    title: "Secret Until Handoff",
    description:
      "Anonymous item codes and server-enforced privacy keep the contributor's identity hidden until physical receipt is confirmed.",
    icon: ShieldCheck,
  },
  {
    title: "Real Community Meetup",
    description:
      "Everyone gathers at a shared venue to drop off, collect, and share the joy of unboxing together.",
    icon: Users,
  },
];

const FAQS = [
  {
    q: "Can I ever receive my own contributed item?",
    a: "Never. Our server-side random allocation uses a cryptographically secure derangement algorithm that mathematically guarantees zero self-assignments and locks the mapping once generated.",
  },
  {
    q: "What if my contributed item is not approved?",
    a: "If an admin rejects a contribution, you will see the moderation note immediately and can submit a replacement item before the contribution deadline.",
  },
  {
    q: "When do I find out who contributed my Mystery Box?",
    a: "The contributor's identity stays strictly private on the server until an admin distributes your item at the meetup and you confirm physical receipt in Antlers.",
  },
  {
    q: "What happens if I register but don't submit an approved item?",
    a: "Only participants with an approved contribution enter the allocation pool. This keeps every exchange 1-for-1 and completely fair for everyone attending.",
  },
];

function formatDateLabel(raw?: string): string {
  if (!raw) return "TBA";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function MysteryBoxLandingView({
  rounds,
}: {
  rounds: MysteryBoxRound[];
}) {
  const prefersReducedMotion = useReducedMotion();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeRounds = rounds.filter(
    (r) => r.status !== "COMPLETED" && r.status !== "CANCELLED"
  );
  const completedRounds = rounds.filter((r) => r.status === "COMPLETED");
  const featuredRound = activeRounds[0] ?? null;

  return (
    <div className="min-h-dvh bg-white text-[#29332D] dark:bg-[#090b1a] dark:text-[#fdf8f0]">
      {/* 1. HERO — Lavender, Dusty Rose & Champagne Gold Atelier (Light V2) / Midnight Velvet & Gold (Dark) */}
      <section className="relative flex min-h-[88dvh] flex-col items-center justify-center overflow-hidden px-4 pb-20 pt-24 sm:px-6 lg:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#F3EFF9_0%,#FAF0F0_48%,#FBF5E4_100%)] dark:bg-[radial-gradient(ellipse_at_top,#3c1026_0%,#15122b_48%,#090b1a_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-[#D9A7A8]/35 blur-3xl dark:opacity-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-1/4 h-96 w-96 rounded-full bg-[#B8A8D2]/35 blur-3xl dark:opacity-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#B8A8D2]/70 to-transparent dark:via-[#e8c574]/50"
        />

        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
          {/* Live Round Status Pill */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#DDD3EE] bg-white/88 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#6B558E] shadow-xs backdrop-blur-xs dark:border-[#e8c574]/35 dark:bg-[#240d1d]/80 dark:text-[#f5dfb0] dark:shadow-lg">
            <Sparkles className="h-3.5 w-3.5 text-[#9C5B60] dark:text-[#e8c574]" aria-hidden="true" />
            <span>
              {featuredRound
                ? `${featuredRound.title} · ${featuredRound.status.replace(/_/g, " ")}`
                : "Antlers Games · Secret Santa Community Exchange"}
            </span>
          </div>

          {/* Sculpted Animated Gift Box Centerpiece */}
          <div className="mt-6">
            <MysteryGiftBox size="lg" />
          </div>

          <p className="mt-2 font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.28em] text-[#9C5B60] dark:text-[#e8c574]">
            Mystery Box · Give a little. Receive a surprise.
          </p>

          <h1 className="mt-4 font-[family-name:var(--font-playfair)] text-4xl font-bold leading-[1.08] tracking-tight text-[#34352F] dark:text-[#fdf8f0] sm:text-5xl md:text-6xl">
            Something wonderful is{" "}
            <span className="text-[#6B558E] dark:bg-gradient-to-r dark:from-[#f5dfb0] dark:via-[#e8c574] dark:to-[#d99b52] dark:bg-clip-text dark:text-transparent">
              waiting for you.
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#63625A] dark:text-[#e6dce4]/90 sm:text-lg">
            Contribute something meaningful. Discover something unexpected.
            Celebrate the joy of sharing.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href={
                featuredRound
                  ? `/games/mystery-box/${featuredRound.id}`
                  : "#active-rounds"
              }
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#6B558E] px-7 py-3 text-sm font-bold text-white shadow-[0_14px_34px_-10px_rgba(107,85,142,0.42)] transition-transform duration-200 hover:scale-[1.02] hover:bg-[#574378] dark:bg-gradient-to-r dark:from-[#e8c574] dark:via-[#f5dfb0] dark:to-[#d99b52] dark:text-[#140a12] dark:shadow-[0_12px_32px_rgba(232,197,116,0.3)]"
            >
              <span>Enter the Mystery Box</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-mystery-works"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#EDD1D2] bg-white/88 px-6 py-3 text-sm font-semibold text-[#9C5B60] transition-colors hover:border-[#D9A7A8] hover:bg-[#FAF0F0] dark:border-[#f5dfb0]/30 dark:bg-[#141630]/75 dark:text-[#fdf8f0] dark:hover:border-[#e8c574] dark:hover:bg-[#240d1d]"
            >
              <span>How it works</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. HOW MYSTERY BOX WORKS — 6-STEP VISUAL STORYTELLING JOURNEY */}
      <section
        id="how-mystery-works"
        className="antlers-ivory-band relative border-t border-[#E8E8DF] px-4 py-20 dark:border-[#f5dfb0]/10 dark:bg-[#0d1024] dark:bg-none sm:px-6 lg:px-10 lg:py-24"
      >
        <div className="mx-auto max-w-5xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.26em] text-[#687C50] dark:text-[#e8c574]">
              The Journey
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#29332D] dark:text-[#fdf8f0] sm:text-4xl">
              From a Secret Gift to a Shared Moment
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc6d4] sm:text-base">
              Every round follows six carefully choreographed steps—keeping the
              surprise intact until the physical exchange is complete.
            </p>
          </div>

          <ol className="relative mt-14 space-y-6 before:absolute before:bottom-6 before:left-6 before:top-6 before:hidden before:w-px before:bg-gradient-to-b before:from-[#244B38]/35 before:via-[#A9BCA0]/70 before:to-[#244B38]/35 dark:before:from-[#e8c574]/60 dark:before:via-[#a8243b]/50 dark:before:to-[#e8c574]/60 sm:before:block md:before:left-1/2">
            {STORY_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isLeft = index % 2 === 0;
              return (
                <motion.li
                  key={step.num}
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: index * 0.04 }}
                  className={`relative grid grid-cols-1 items-center gap-4 md:grid-cols-2 ${
                    isLeft ? "" : "md:text-left"
                  }`}
                >
                  <div
                    className={`${
                      isLeft ? "md:pr-12 md:text-right" : "md:col-start-2 md:pl-12"
                    }`}
                  >
                    <div className="rounded-2xl border border-[#E8E8DF] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(36,75,56,0.12)] dark:border-[#f5dfb0]/15 dark:bg-gradient-to-br dark:from-[#181533] dark:via-[#1b1126] dark:to-[#130d1e] dark:shadow-xl">
                      <div
                        className={`flex items-center gap-3 ${
                          isLeft ? "md:justify-end" : ""
                        }`}
                      >
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8D8] bg-[#E9F1E7] text-[#244B38] dark:border-[#e8c574]/35 dark:bg-[#a8243b]/25 dark:text-[#f5dfb0]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="font-[family-name:var(--font-montserrat)] text-xs font-bold tracking-[0.2em] text-[#687C50] dark:text-[#e8c574]">
                          STEP {step.num}
                        </span>
                      </div>
                      <h3 className="mt-4 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#29332D] dark:text-[#fdf8f0]">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-[#244B38] dark:text-[#f5dfb0]/85">
                        {step.subtitle}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc6d4]">
                        {step.body}
                      </p>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 3. WHAT MAKES IT SPECIAL */}
      <section className="antlers-organic-canvas border-t border-[#E8E8DF] px-4 py-20 dark:border-[#f5dfb0]/10 dark:bg-[#120d1f] dark:bg-none sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.26em] text-[#687C50] dark:text-[#e8c574]">
              Why Mystery Box
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#29332D] dark:text-[#fdf8f0] sm:text-4xl">
              Built for Joy, Fairness &amp; Real Connection
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SPECIAL_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-[#E8E8DF] bg-white p-6 shadow-[0_12px_30px_-16px_rgba(36,75,56,0.1)] dark:border-[#f5dfb0]/14 dark:bg-[#19132b]/90 dark:shadow-lg"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCE8D8] bg-[#E9F1E7] text-[#244B38] dark:border-[#e8c574]/35 dark:bg-[#e8c574]/12 dark:text-[#f5dfb0]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#29332D] dark:text-[#fdf8f0]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc6d4]">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. ACTIVE & UPCOMING ROUNDS (REAL FIRESTORE DATA ONLY) */}
      <section
        id="active-rounds"
        className="antlers-ivory-band border-t border-[#E8E8DF] px-4 py-20 dark:border-[#f5dfb0]/10 dark:bg-[#0a0c1c] dark:bg-none sm:px-6 lg:px-10"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.26em] text-[#687C50] dark:text-[#e8c574]">
                Live Rounds
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#29332D] dark:text-[#fdf8f0] sm:text-4xl">
                Current Mystery Box Rounds
              </h2>
            </div>
            <Link
              href="/games"
              className="text-xs font-semibold text-[#244B38] hover:underline dark:text-[#f5dfb0]"
            >
              ← Back to Games Center
            </Link>
          </div>

          {activeRounds.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {activeRounds.map((round) => (
                <article
                  key={round.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#DCE8D8] bg-white p-7 shadow-[0_18px_46px_-18px_rgba(36,75,56,0.14)] dark:border-[#e8c574]/25 dark:bg-gradient-to-br dark:from-[#230e20] dark:via-[#15132c] dark:to-[#0e1024] dark:shadow-2xl"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A9BCA0] bg-[#E9F1E7] px-3 py-1 text-[11px] font-bold text-[#244B38] dark:border-[#e8c574]/40 dark:bg-[#e8c574]/15 dark:text-[#f5dfb0]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>{round.status.replace(/_/g, " ")}</span>
                      </span>
                      <span className="text-xs text-[#5B665E] dark:text-[#cfc6d4]">
                        {round.participantCount} / {round.maxParticipants} joined
                      </span>
                    </div>

                    <h3 className="mt-4 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#fdf8f0]">
                      {round.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5B665E] dark:text-[#e6dce4]/85">
                      {round.description}
                    </p>

                    <dl className="mt-5 grid grid-cols-1 gap-2.5 border-y border-[#E8E8DF] py-4 text-xs text-[#5B665E] dark:border-[#f5dfb0]/12 dark:text-[#d6cedc] sm:grid-cols-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#244B38] dark:text-[#e8c574]" aria-hidden="true" />
                        <span>
                          <strong>Meetup:</strong> {formatDateLabel(round.meetupDate)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#244B38] dark:text-[#e8c574]" aria-hidden="true" />
                        <span className="truncate">
                          <strong>Venue:</strong> {round.meetupLocation}
                        </span>
                      </div>
                      <div>
                        <strong>Reg. closes:</strong>{" "}
                        {formatDateLabel(round.registrationClosesAt)}
                      </div>
                      <div>
                        <strong>Contribution by:</strong>{" "}
                        {formatDateLabel(round.contributionDeadline)}
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href={`/games/mystery-box/${round.id}`}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#244B38] px-5 py-2.5 text-xs font-bold text-white transition-transform hover:scale-[1.02] hover:bg-[#315C43] dark:bg-gradient-to-r dark:from-[#e8c574] dark:to-[#f5dfb0] dark:text-[#140a12]"
                    >
                      <span>View &amp; Join Round</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/games/mystery-box/${round.id}/my-box`}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#29332D]/18 bg-[#F8F8F2] px-4 py-2.5 text-xs font-semibold text-[#29332D] hover:border-[#244B38]/40 hover:bg-[#E9F1E7] dark:border-[#f5dfb0]/30 dark:bg-transparent dark:text-[#fdf8f0] dark:hover:border-[#e8c574]"
                    >
                      <span>My Mystery Box</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-3xl border border-[#DCE8D8] bg-white p-10 text-center shadow-[0_18px_46px_-18px_rgba(36,75,56,0.12)] dark:border-[#e8c574]/22 dark:bg-gradient-to-br dark:from-[#210d1e] dark:via-[#13142b] dark:to-[#0d0f22] dark:shadow-2xl sm:p-14">
              <MysteryGiftBox size="sm" />
              <h3 className="mt-5 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#fdf8f0]">
                The Next Mystery Box Round Is Being Wrapped
              </h3>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#5B665E] dark:text-[#cfc6d4]">
                There are no active Mystery Box rounds open at this moment. As
                soon as the Antlers team publishes the next seasonal exchange,
                registration will open right here.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/home"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#244B38] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#315C43] dark:bg-[#e8c574] dark:text-[#140a12] dark:hover:bg-[#f5dfb0]"
                >
                  <span>Explore Marketplace</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/swap-events"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#29332D]/18 bg-[#F8F8F2] px-5 py-2.5 text-xs font-semibold text-[#29332D] hover:border-[#244B38]/40 hover:bg-[#E9F1E7] dark:border-[#f5dfb0]/30 dark:bg-transparent dark:text-[#fdf8f0] dark:hover:border-[#e8c574]"
                >
                  <span>Check Swap Events</span>
                </Link>
              </div>
            </div>
          )}

          {/* 5. COMPLETED ROUNDS */}
          {completedRounds.length > 0 ? (
            <div className="mt-16">
              <p className="font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.24em] text-[#687C50] dark:text-[#e8c574]">
                Archive
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#fdf8f0]">
                Completed Mystery Box Rounds
              </h3>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {completedRounds.map((r) => (
                  <Link
                    key={r.id}
                    href={`/games/mystery-box/${r.id}/my-box`}
                    className="rounded-2xl border border-[#E8E8DF] bg-white p-5 no-underline transition hover:border-[#A9BCA0] dark:border-[#f5dfb0]/14 dark:bg-[#14162e] dark:hover:border-[#e8c574]/40"
                  >
                    <span className="text-[11px] font-semibold text-[#687C50] dark:text-[#e8c574]">
                      Completed · {formatDateLabel(r.meetupDate)}
                    </span>
                    <h4 className="mt-2 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#29332D] dark:text-[#fdf8f0]">
                      {r.title}
                    </h4>
                    <p className="mt-1 text-xs text-[#5B665E] dark:text-[#cfc6d4]">
                      {r.meetupLocation} · {r.participantCount} participants
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* 6. FAQ ACCORDION */}
      <section className="antlers-organic-canvas border-t border-[#E8E8DF] px-4 py-20 dark:border-[#f5dfb0]/10 dark:bg-[#0d1024] dark:bg-none sm:px-6 lg:px-10">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p className="font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.26em] text-[#687C50] dark:text-[#e8c574]">
              Questions &amp; Answers
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#29332D] dark:text-[#fdf8f0]">
              How the Secret Stays Safe
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-[#E8E8DF] bg-white shadow-2xs dark:border-[#f5dfb0]/14 dark:bg-[#161530]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#29332D] dark:text-[#fdf8f0]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#244B38] transition-transform dark:text-[#e8c574] ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-[#E8E8DF] bg-[#F8F8F2] px-5 py-4 text-sm leading-relaxed text-[#5B665E] dark:border-[#f5dfb0]/10 dark:bg-transparent dark:text-[#cfc6d4]">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. FINAL CTA */}
      <section className="border-t border-[#DDD3EE] bg-[radial-gradient(ellipse_at_bottom,#F3EFF9_0%,#FAF0F0_55%,#FFFFFF_100%)] px-4 py-20 text-center dark:border-[#f5dfb0]/10 dark:bg-[radial-gradient(ellipse_at_bottom,#3c1026_0%,#090b1a_72%)] sm:px-6 lg:px-10">
        <div className="mx-auto max-w-2xl">
          <p className="font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.26em] text-[#9C5B60] dark:text-[#e8c574]">
            Ready to Unbox?
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#34352F] dark:text-[#fdf8f0] sm:text-4xl">
            Give a Little. Receive a Surprise.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc6d4] sm:text-base">
            Join an open Mystery Box round, share something meaningful from your
            shelf, and meet your community for an unforgettable exchange.
          </p>
          <div className="mt-8">
            <Link
              href={
                featuredRound
                  ? `/games/mystery-box/${featuredRound.id}`
                  : "#active-rounds"
              }
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#6B558E] px-8 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#574378] dark:bg-gradient-to-r dark:from-[#e8c574] dark:via-[#f5dfb0] dark:to-[#d99b52] dark:text-[#140a12] dark:shadow-xl"
            >
              <span>Enter the Mystery Box</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
