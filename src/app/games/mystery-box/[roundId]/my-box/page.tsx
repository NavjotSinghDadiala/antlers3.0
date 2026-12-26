import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Gift,
  Lock,
  MapPin,
  Sparkles,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import { getUserMysteryBoxState } from "@/lib/mystery-box/rounds.server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Mystery Box",
  robots: { index: false, follow: false },
};

export default async function MyMysteryBoxPage({
  params,
}: {
  params: Promise<{ roundId: string }>;
}) {
  const { roundId } = await params;
  const session = await getServerSession();
  if (!session) {
    redirect(
      `/signin?returnTo=${encodeURIComponent(`/games/mystery-box/${roundId}/my-box`)}`
    );
  }

  const state = await getUserMysteryBoxState(roundId, session.uid);
  if (!state) notFound();

  const { round, participant, contribution, reveal } = state;
  const isRegistered = participant?.status === "REGISTERED";
  const isApproved = contribution?.status === "APPROVED";
  const isAllocated = Boolean(reveal);
  const isCompleted = reveal?.exchangeStatus === "COMPLETED";

  const timeline = [
    {
      label: "Joined Round",
      done: isRegistered,
      detail: isRegistered
        ? `Registered${participant?.checkedInAt ? " · Checked in at meetup" : ""}`
        : "Not registered yet",
    },
    {
      label: "Contribution Approved",
      done: isApproved,
      detail: !contribution
        ? `Submit one item before ${round.contributionDeadline}`
        : contribution.status === "APPROVED"
          ? `"${contribution.itemName}" approved for the allocation pool`
          : contribution.status === "REJECTED"
            ? `Rejected: ${contribution.moderationNotes || "Submit a replacement"}`
            : `"${contribution.itemName}" pending admin review`,
    },
    {
      label: "Random Allocation Locked",
      done: isAllocated,
      detail: isAllocated
        ? `Assigned Mystery Code ${reveal?.anonymousCode}`
        : round.allocationLocked
          ? "Not eligible (no approved contribution)"
          : "Waiting for round allocation",
    },
    {
      label: "Meetup Exchange & Secret Reveal",
      done: isCompleted,
      detail: isCompleted
        ? `Completed · Gifted by ${reveal?.contributorName}`
        : reveal
          ? `Current status: ${reveal.exchangeStatus.replace(/_/g, " ")}`
          : `Meetup on ${round.meetupDate} at ${round.meetupLocation}`,
    },
  ];

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#350f23_0%,#12132a_48%,#090b1a_100%)] px-4 py-10 text-[#fdf8f0] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">
        <Link
          href={`/games/mystery-box/${roundId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5dfb0] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Round Details</span>
        </Link>

        <div className="mt-5 rounded-3xl border border-[#e8c574]/25 bg-[#121229]/95 p-6 shadow-2xl sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-[family-name:var(--font-montserrat)] text-xs font-bold uppercase tracking-[0.22em] text-[#e8c574]">
                My Mystery Box Journey
              </p>
              <h1 className="mt-1 font-[family-name:var(--font-playfair)] text-3xl font-bold text-[#fdf8f0]">
                {round.title}
              </h1>
            </div>
            <span className="rounded-full border border-[#e8c574]/40 bg-[#e8c574]/15 px-3.5 py-1 text-xs font-bold text-[#f5dfb0]">
              {round.status.replace(/_/g, " ")}
            </span>
          </div>

          {/* Visual 4-Stage Progress Timeline */}
          <ol className="mt-8 space-y-4">
            {timeline.map((step, idx) => (
              <li
                key={step.label}
                className={`flex items-start gap-4 rounded-2xl border p-4 ${
                  step.done
                    ? "border-[#7ea384]/35 bg-[#7ea384]/10"
                    : "border-[#f5dfb0]/12 bg-[#191733]"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    step.done
                      ? "bg-[#7ea384] text-[#090b1a]"
                      : "border border-[#e8c574]/40 text-[#f5dfb0]"
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#fdf8f0]">{step.label}</p>
                  <p className="mt-0.5 text-xs text-[#cfc6d4]">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          {/* Meetup Details Strip */}
          <div className="mt-6 flex flex-wrap gap-4 rounded-2xl border border-[#f5dfb0]/12 bg-[#181430] p-4 text-xs text-[#d6cedc]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#e8c574]" aria-hidden="true" />
              <strong>Meetup:</strong> {round.meetupDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#e8c574]" aria-hidden="true" />
              <strong>Venue:</strong> {round.meetupLocation}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#e8c574]" aria-hidden="true" />
              <strong>Contribution Deadline:</strong> {round.contributionDeadline}
            </span>
          </div>

          {/* Clear Next Action */}
          <div className="mt-7 flex flex-wrap gap-3">
            {!isRegistered ? (
              <Link
                href={`/games/mystery-box/${roundId}`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] to-[#f5dfb0] px-6 py-2.5 text-sm font-bold text-[#140a12]"
              >
                <span>Join Round First</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : !round.allocationLocked &&
              (!contribution || contribution.status === "REJECTED") ? (
              <Link
                href={`/games/mystery-box/${roundId}/contribute`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] to-[#f5dfb0] px-6 py-2.5 text-sm font-bold text-[#140a12]"
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                <span>
                  {contribution?.status === "REJECTED"
                    ? "Submit Replacement Contribution"
                    : "Submit Your Contribution"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : isAllocated ? (
              <Link
                href={`/games/mystery-box/${roundId}/reveal`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] via-[#f5dfb0] to-[#d99b52] px-6 py-2.5 text-sm font-bold text-[#140a12] shadow-lg"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isCompleted
                    ? "View Completed Mystery & Secret Contributor"
                    : "Open Your Mystery Reveal"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#f5dfb0]/20 bg-[#1a1836] px-5 py-2.5 text-xs font-semibold text-[#cfc6d4]">
                <Lock className="h-3.5 w-3.5 text-[#e8c574]" aria-hidden="true" />
                <span>Allocation will unlock once the round closes</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
