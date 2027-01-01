import type { Metadata } from "next";
import Image from "next/image";
import { Calendar, CheckCircle2, Gamepad2, Lock, RefreshCw } from "lucide-react";
import { PublicCtaBand } from "@/components/public/PublicCtaBand";
import { PublicPageHero } from "@/components/public/PublicPageHero";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { SwapEventRegisterButton } from "@/components/swaps/SwapEventRegisterButton";
import { getServerSession } from "@/lib/auth/session";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { getPublicSwapEvents } from "@/lib/swaps/public-swaps.server";
import { RevealSection } from "@/lib/motion/RevealSection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Swap Events",
  description:
    "Discover Antlers' event-based hidden-participation Swap Game—submit an item and receive a fair, randomized community match.",
};

const SWAP_HIGHLIGHTS = [
  "Item submission & moderation before matching",
  "Hidden participation until assignments are revealed",
  "Fair randomized matching across approved participants",
  "Two-sided delivery & completion confirmation",
];

export default async function SwapEventsPage() {
  const [{ events, status }, session] = await Promise.all([
    getPublicSwapEvents(),
    getServerSession(),
  ]);

  const registeredEventIds = new Set<string>();
  if (session && isFirebaseAdminConfigured() && events.length > 0) {
    const db = getAdminDb();
    await Promise.all(
      events.map(async (ev) => {
        const regSnap = await db
          .collection("swapEvents")
          .doc(ev.id)
          .collection("registrations")
          .doc(session.uid)
          .get()
          .catch(() => null);
        if (regSnap?.exists && regSnap.data()?.status === "REGISTERED") {
          registeredEventIds.add(ev.id);
        }
      })
    );
  }

  return (
    <div className="antlers-gold-band min-h-dvh">
      <PublicPageHero
        eyebrow="Antlers Swap Game"
        title="Community"
        accentWord="Swap Events"
        description="A celebratory, fair item exchange where members submit approved items and receive a randomized match from another participant."
        imageSrc={ANTLERS_MEDIA.background2}
        lightImageSrc={ANTLERS_MEDIA.editorialSwapCelebration}
        imageAlt="Sunlit community swap table with books, vinyl, and ceramics"
        palette="gold"
      />

      <section className="relative overflow-hidden px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <Image
          src={ANTLERS_MEDIA.editorialSwapCelebration}
          alt=""
          aria-hidden="true"
          fill
          loading="lazy"
          sizes="100vw"
          className="pointer-events-none object-cover object-center opacity-20 dark:hidden"
        />
        <Image
          src={ANTLERS_MEDIA.antlers4}
          alt=""
          aria-hidden="true"
          fill
          loading="lazy"
          sizes="100vw"
          className="pointer-events-none hidden object-cover object-center opacity-24 dark:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FBF5E4]/86 via-[#F8F5EF]/82 to-[#F6F0E6]/90 dark:from-[#16110e]/85 dark:via-[#1a1411]/80 dark:to-[#120f0d]/92"
        />

        <div className="relative z-10 mx-auto max-w-6xl">
        {/* How the Swap Game Works */}
        <RevealSection className="grid grid-cols-1 gap-8 rounded-3xl border border-[#EFE0B6] bg-white p-7 shadow-[0_16px_42px_-16px_rgba(145,109,31,0.14)] dark:border-[#faf6f1]/12 dark:bg-[#1a1411] dark:shadow-xl sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#EFE0B6] bg-[#FBF5E4] px-3.5 py-1 text-xs font-semibold text-[#916D1F] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hidden-Participation Exchange</span>
            </div>
            <h2 className="mt-4 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1] sm:text-3xl">
              Fair, Randomized Item Swapping
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6] sm:text-base">
              During an open Swap Event, members submit an item for moderation.
              Submissions stay private until the matching round runs, ensuring
              every exchange is generous, surprising, and fair.
            </p>
          </div>

          <div className="lg:col-span-5">
            <ul className="space-y-3">
              {SWAP_HIGHLIGHTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 rounded-xl border border-[#EFE0B6]/80 bg-[#FBF5E4]/65 p-3.5 text-sm text-[#34352F] dark:border-[#faf6f1]/8 dark:bg-[#16110e] dark:text-[#f5efe9]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#B85D42] dark:text-[#d99b52]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </RevealSection>

        {/* Real Firestore Swap Events List OR Honest Empty State */}
        <RevealSection className="mt-12">
          <div id="scheduled-events" className="mb-6 flex items-center justify-between scroll-mt-24">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#916D1F] dark:text-[#ecc086]">
                Live Schedule
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1] sm:text-3xl">
                Scheduled Swap Events
              </h2>
            </div>
          </div>

          {events.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {events.map((ev) => (
                <article
                  key={ev.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#EFE0B6] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(145,109,31,0.12)] dark:border-[#faf6f1]/12 dark:bg-[#1a1411] dark:shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EFE0B6] bg-[#FBF5E4] px-3 py-1 text-[11px] font-semibold text-[#916D1F] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        <span>{ev.status.replace(/_/g, " ")}</span>
                      </span>
                      {ev.isWeekly ? (
                        <span className="text-xs font-medium text-[#7D7B72] dark:text-[#a6988a]">
                          Weekly Event
                        </span>
                      ) : null}
                    </div>
                    <h3 className="mt-4 font-[family-name:var(--font-playfair)] text-xl font-bold text-[#34352F] dark:text-[#faf6f1]">
                      {ev.name}
                    </h3>
                    {ev.description ? (
                      <p className="mt-2 text-sm leading-relaxed text-[#63625A] dark:text-[#cfc3b6]">
                        {ev.description}
                      </p>
                    ) : null}
                    {ev.location || ev.scheduledDay || ev.registrationDeadline ? (
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#7D7B72] dark:text-[#a6988a]">
                        {ev.location ? <span>Location: {ev.location}</span> : null}
                        {ev.scheduledDay ? (
                          <span>Schedule: {ev.scheduledDay}</span>
                        ) : null}
                        {ev.registrationDeadline ? (
                          <span>Deadline: {ev.registrationDeadline}</span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8DFD1] pt-4 text-xs text-[#7D7B72] dark:border-[#faf6f1]/10 dark:text-[#a6988a]">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-[#B85D42] dark:text-[#d99b52]" aria-hidden="true" />
                      <span>
                        {ev.approvedParticipantCount}
                        {ev.maxParticipants > 0 ? ` / ${ev.maxParticipants}` : ""}{" "}
                        registered
                      </span>
                    </span>
                    <SwapEventRegisterButton
                      eventId={ev.id}
                      eventStatus={ev.status}
                      isFull={
                        ev.maxParticipants > 0 &&
                        ev.approvedParticipantCount >= ev.maxParticipants
                      }
                      initialRegistered={registeredEventIds.has(ev.id)}
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-[#F0CBBF] bg-white/92 p-10 text-center shadow-sm dark:border-[#faf6f1]/12 dark:bg-[#16110e] dark:shadow-xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#EFE0B6] bg-[#FBF5E4] text-[#916D1F] dark:border-[#d99b52]/35 dark:bg-[#d99b52]/12 dark:text-[#ecc086]">
                <Gamepad2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#34352F] dark:text-[#faf6f1]">
                No Active Swap Events Right Now
              </h3>
              <p className="mx-auto mt-2.5 max-w-md text-sm text-[#63625A] dark:text-[#cfc3b6]">
                {status === "error"
                  ? "Could not load swap events right now. Please try again shortly."
                  : "New swap rounds appear here as soon as registration opens."}
              </p>
            </div>
          )}
        </RevealSection>
        </div>
      </section>

      <PublicCtaBand
        eyebrow="Participate"
        heading="Ready for the Next Swap Round?"
        description="Sign in with Google to register for open Swap Events and track your match."
        returnTo="/dashboard?intent=swap"
        bandClass="antlers-linen-band"
        primaryCtaLabel="View Live Schedule"
        primaryCtaHref="#scheduled-events"
      />
    </div>
  );
}
