"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Gift, Loader2, LogIn, Sparkles } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import type { MysteryBoxRoundStatus } from "@/types/mystery-box";

interface RoundJoinActionsProps {
  roundId: string;
  roundStatus: MysteryBoxRoundStatus;
  isFull: boolean;
  isRegistered: boolean;
  hasContribution: boolean;
  allocationLocked: boolean;
}

export function RoundJoinActions({
  roundId,
  roundStatus,
  isFull,
  isRegistered,
  hasContribution,
  allocationLocked,
}: RoundJoinActionsProps) {
  const router = useRouter();
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(
    null
  );

  const handleJoin = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/mystery-box/rounds/${encodeURIComponent(roundId)}/join`,
        { method: "POST" }
      );
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message || "Could not join round.");
      setFeedback({ tone: "ok", text: body.message || "You're registered!" });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not join round.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async () => {
    if (!window.confirm("Withdraw from this Mystery Box round?")) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/mystery-box/rounds/${encodeURIComponent(roundId)}/withdraw`,
        { method: "POST" }
      );
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message || "Could not withdraw.");
      setFeedback({ tone: "ok", text: "Withdrawn from round." });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "err",
        text: err instanceof Error ? err.message : "Could not withdraw.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {feedback ? (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.tone === "ok"
              ? "border-[#7ea384]/40 bg-[#7ea384]/15 text-[#c9e6ce]"
              : "border-[#c96a52]/40 bg-[#a8243b]/25 text-[#ffd5cc]"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {!isAuthenticated ? (
          <button
            type="button"
            disabled={isAuthenticating}
            onClick={() =>
              void triggerGoogleSignIn(`/games/mystery-box/${roundId}`)
            }
            className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] to-[#f5dfb0] px-6 py-2.5 text-sm font-bold text-[#140a12]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>
              {isAuthenticating ? "Signing in..." : "Sign in with Google to Join"}
            </span>
          </button>
        ) : isRegistered ? (
          <>
            {!allocationLocked ? (
              <Link
                href={`/games/mystery-box/${roundId}/contribute`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] to-[#f5dfb0] px-6 py-2.5 text-sm font-bold text-[#140a12]"
              >
                <Gift className="h-4 w-4" aria-hidden="true" />
                <span>
                  {hasContribution
                    ? "View / Update Contribution"
                    : "Submit Your Mystery Contribution"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href={`/games/mystery-box/${roundId}/reveal`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] to-[#f5dfb0] px-6 py-2.5 text-sm font-bold text-[#140a12]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Unbox Your Mystery Reveal</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}

            <Link
              href={`/games/mystery-box/${roundId}/my-box`}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#f5dfb0]/30 px-5 py-2.5 text-xs font-semibold text-[#fdf8f0] hover:border-[#e8c574]"
            >
              <span>My Mystery Box</span>
            </Link>

            {!allocationLocked ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleWithdraw()}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#f5dfb0]/20 px-4 py-2 text-xs font-medium text-[#cfc6d4] hover:border-[#a8243b] hover:text-[#ffd5cc] disabled:opacity-50"
              >
                Withdraw
              </button>
            ) : null}
          </>
        ) : roundStatus === "REGISTRATION_OPEN" && !isFull ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleJoin()}
            className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#e8c574] via-[#f5dfb0] to-[#d99b52] px-7 py-2.5 text-sm font-bold text-[#140a12] shadow-lg disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{busy ? "Joining..." : "Join This Mystery Box Round"}</span>
          </button>
        ) : (
          <span className="inline-flex rounded-full border border-[#f5dfb0]/20 bg-[#141630] px-5 py-2.5 text-xs font-semibold text-[#cfc6d4]">
            {isFull
              ? "This round is currently full"
              : `Registration is ${roundStatus.replace(/_/g, " ").toLowerCase()}`}
          </span>
        )}
      </div>
    </div>
  );
}
