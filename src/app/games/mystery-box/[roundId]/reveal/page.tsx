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
      <div className="antlers-organic-canvas flex min-h-dvh items-center justify-center px-4 text-center dark:bg-[#090b1a] dark:bg-none dark:text-[#fdf8f0]">
        <div className="max-w-md rounded-3xl border border-[#DCE8D8] bg-white p-8 shadow-lg dark:border-[#e8c574]/25 dark:bg-[#121229] dark:shadow-2xl">
          <h1 className="font-[family-name:var(--font-playfair)] text-2xl font-bold text-[#29332D] dark:text-[#fdf8f0]">
            No Mystery Reveal Available Yet
          </h1>
          <p className="mt-3 text-sm text-[#5B665E] dark:text-[#cfc6d4]">
            {state.round.allocationLocked
              ? "Your account did not have an approved contribution in the locked allocation pool for this round."
              : "Random allocation has not been generated for this round yet. Check back once the round closes!"}
          </p>
          <Link
            href={`/games/mystery-box/${roundId}/my-box`}
            className="mt-6 inline-flex rounded-full bg-[#244B38] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#315C43] dark:bg-[#e8c574] dark:text-[#140a12]"
          >
            Back to My Mystery Box
          </Link>
        </div>
      </div>
    );
  }

  return <MysteryRevealClient reveal={state.reveal} />;
}
