import { notFound, redirect } from "next/navigation";
import { ContributionFormClient } from "@/components/mystery-box/ContributionFormClient";
import { getServerSession } from "@/lib/auth/session";
import { getUserMysteryBoxState } from "@/lib/mystery-box/rounds.server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Submit Mystery Contribution",
  robots: { index: false, follow: false },
};

export default async function MysteryBoxContributePage({
  params,
}: {
  params: Promise<{ roundId: string }>;
}) {
  const { roundId } = await params;
  const session = await getServerSession();
  if (!session) {
    redirect(
      `/signin?returnTo=${encodeURIComponent(`/games/mystery-box/${roundId}/contribute`)}`
    );
  }

  const state = await getUserMysteryBoxState(roundId, session.uid);
  if (!state) notFound();

  if (state.participant?.status !== "REGISTERED") {
    redirect(`/games/mystery-box/${roundId}`);
  }

  return (
    <ContributionFormClient
      roundId={roundId}
      roundTitle={state.round.title}
      existingContribution={state.contribution}
    />
  );
}
