import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MysteryRevealClient } from "@/components/mystery-box/MysteryRevealClient";
import { getServerSession } from "@/lib/auth/session";
import { getUserMysteryBoxState } from "@/lib/mystery-box/rounds.server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mystery Reveal",
  robots: { index: false, follow: false },
};

export default async function MysteryBoxRevealPage({
  params,
}: {
  params: Promise<{ roundId: string }>;
}) {
  const { roundId } = await params;
  const session = await getServerSession();
  if (!session) {
    redirect(
      `/signin?returnTo=${encodeURIComponent(`/games/mystery-box/${roundId}/reveal`)}`
    );
  }

  const state = await getUserMysteryBoxState(roundId, session.uid);
  if (!state) notFound();

  if (!state.reveal) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#090b1a] px-4 text-center text-[#fdf8f0]">
        <div className="max-w-md rounded-3xl border border-[#e8c574]/25 bg-[#121229] p-8 shadow-2xl">
          <h1 className="font-[family-name:var(--font-playfair)] text-2xl font-bold">
            No Mystery Reveal Available Yet
          </h1>
          <p className="mt-3 text-sm text-[#cfc6d4]">
            {state.round.allocationLocked
              ? "Your account did not have an approved contribution in the locked allocation pool for this round."
              : "Random allocation has not been generated for this round yet. Check back once the round closes!"}
          </p>
          <Link
            href={`/games/mystery-box/${roundId}/my-box`}
            className="mt-6 inline-flex rounded-full bg-[#e8c574] px-6 py-2.5 text-xs font-bold text-[#140a12]"
          >
            Back to My Mystery Box
          </Link>
        </div>
      </div>
    );
  }

  return <MysteryRevealClient reveal={state.reveal} />;
}
