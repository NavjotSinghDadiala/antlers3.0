import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, MapPin, ShieldCheck, Sparkles, Users } from "lucide-react";
import { MysteryGiftBox } from "@/components/mystery-box/MysteryGiftBox";
import { RoundJoinActions } from "@/components/mystery-box/RoundJoinActions";
import { getServerSession } from "@/lib/auth/session";
import {
  getMysteryBoxRoundById,
  getUserMysteryBoxState,
} from "@/lib/mystery-box/rounds.server";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ roundId: string }>;
}): Promise<Metadata> {
  const { roundId } = await params;
  const round = await getMysteryBoxRoundById(roundId, false);
  if (!round) {
    return { title: "Mystery Box Round", robots: { index: false, follow: false } };
  }
  return {
    title: `${round.title} — Mystery Box`,
    description: round.description.slice(0, 160),
  };
}

export default async function MysteryBoxRoundDetailPage({
  params,
}: {
  params: Promise<{ roundId: string }>;
}) {
  const { roundId } = await params;
  const [session, round] = await Promise.all([
    getServerSession(),
    getMysteryBoxRoundById(roundId, false),
  ]);

  if (!round) notFound();

  const userState = session
    ? await getUserMysteryBoxState(roundId, session.uid)
    : null;

  const isRegistered = userState?.participant?.status === "REGISTERED";
  const hasContribution = Boolean(userState?.contribution);
  const isFull =
    round.maxParticipants > 0 && round.participantCount >= round.maxParticipants;

  return (
    <div className="antlers-organic-canvas min-h-dvh px-4 py-10 dark:bg-[radial-gradient(ellipse_at_top,#350f23_0%,#12132a_48%,#090b1a_100%)] dark:text-[#fdf8f0] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/games/mystery-box"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#244B38] hover:underline dark:text-[#f5dfb0]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Mystery Box</span>
        </Link>

        <div className="mt-6 grid grid-cols-1 items-center gap-8 rounded-3xl border border-[#DCE8D8] bg-white p-7 shadow-[0_20px_50px_-18px_rgba(36,75,56,0.14)] dark:border-[#e8c574]/25 dark:bg-[#121229]/90 dark:shadow-2xl sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A9BCA0] bg-[#E9F1E7] px-3.5 py-1 text-[11px] font-bold text-[#244B38] dark:border-[#e8c574]/40 dark:bg-[#e8c574]/15 dark:text-[#f5dfb0]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{round.status.replace(/_/g, " ")}</span>
            </span>

            <h1 className="mt-4 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#29332D] dark:text-[#fdf8f0] sm:text-4xl">
              {round.title}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-[#5B665E] dark:text-[#e6dce4]/90 sm:text-base">
              {round.description}
            </p>

            <dl className="mt-6 grid grid-cols-1 gap-3 border-y border-[#E8E8DF] py-5 text-xs text-[#5B665E] dark:border-[#f5dfb0]/12 dark:text-[#d6cedc] sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#244B38] dark:text-[#e8c574]" aria-hidden="true" />
                <span>
                  <strong>Meetup:</strong> {round.meetupDate}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#244B38] dark:text-[#e8c574]" aria-hidden="true" />
                <span>
                  <strong>Location:</strong> {round.meetupLocation}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#244B38] dark:text-[#e8c574]" aria-hidden="true" />
                <span>
                  <strong>Participants:</strong> {round.participantCount} /{" "}
                  {round.maxParticipants}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#244B38] dark:text-[#e8c574]" aria-hidden="true" />
                <span>
                  <strong>Approved Gifts:</strong> {round.approvedContributionCount}
                </span>
              </div>
              <div>
                <strong>Registration closes:</strong> {round.registrationClosesAt}
              </div>
              <div>
                <strong>Contribution deadline:</strong> {round.contributionDeadline}
              </div>
            </dl>

            {round.meetupVenueDetails ? (
              <p className="mt-4 text-xs leading-relaxed text-[#5B665E] dark:text-[#cfc6d4]">
                <strong className="text-[#29332D] dark:text-[#f5dfb0]">Venue Notes:</strong>{" "}
                {round.meetupVenueDetails}
              </p>
            ) : null}

            {round.rules ? (
              <div className="mt-4 rounded-xl border border-[#E8E8DF] bg-[#F8F8F2] p-4 text-xs leading-relaxed text-[#5B665E] dark:border-[#f5dfb0]/12 dark:bg-[#1a1530] dark:text-[#cfc6d4]">
                <strong className="block text-[#29332D] dark:text-[#f5dfb0]">Participation Rules</strong>
                <p className="mt-1 whitespace-pre-line">{round.rules}</p>
              </div>
            ) : null}

            <div className="mt-7">
              <RoundJoinActions
                roundId={round.id}
                roundStatus={round.status}
                isFull={isFull}
                isRegistered={isRegistered}
                hasContribution={hasContribution}
                allocationLocked={round.allocationLocked}
              />
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <MysteryGiftBox size="md" />
          </div>
        </div>
      </div>
    </div>
  );
}
