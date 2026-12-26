"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, LogIn, X } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";

interface SwapEventRegisterButtonProps {
  eventId: string;
  eventStatus: string;
  isFull: boolean;
  initialRegistered: boolean;
}

export function SwapEventRegisterButton({
  eventId,
  eventStatus,
  isFull,
  initialRegistered,
}: SwapEventRegisterButtonProps) {
  const router = useRouter();
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();
  const [registered, setRegistered] = useState(initialRegistered);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (eventStatus !== "REGISTRATION_OPEN" && !registered) {
    return (
      <span className="text-xs font-medium text-[#737D74] dark:text-[#a6988a]">
        Registration {eventStatus.replace(/_/g, " ").toLowerCase()}
      </span>
    );
  }

  if (!isAuthenticated) {
    return (
      <button
        type="button"
        disabled={isAuthenticating}
        onClick={() => void triggerGoogleSignIn("/swap-events")}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#B85D42] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#9F4C34] disabled:opacity-60 dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
      >
        <LogIn className="h-3.5 w-3.5" />
        <span>Login to Register</span>
      </button>
    );
  }

  const toggleRegistration = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(
        `/api/swap-events/${encodeURIComponent(eventId)}/register`,
        { method: registered ? "DELETE" : "POST" }
      );
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(body.message || "Request failed.");
      setRegistered(!registered);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      {registered ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void toggleRegistration()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#A9BCA0] bg-[#E9F1E7] px-3.5 py-1.5 text-xs font-semibold text-[#244B38] hover:border-[#E5C2B8] hover:bg-[#FCF0EC] hover:text-[#9A402A] disabled:opacity-60 dark:border-[#7ea384]/50 dark:bg-[#7ea384]/15 dark:text-[#b5d6ba] dark:hover:bg-[#c96a52]/20 dark:hover:text-[#f0b4a4]"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" />
          )}
          <span>Registered (Cancel)</span>
          <X className="h-3 w-3" />
        </button>
      ) : (
        <button
          type="button"
          disabled={busy || isFull}
          onClick={() => void toggleRegistration()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#B85D42] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#9F4C34] disabled:opacity-50 dark:bg-[#d99b52] dark:text-[#120f0d] dark:hover:bg-[#ecc086]"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          <span>{isFull ? "Event Full" : "Register Now"}</span>
        </button>
      )}
      {error ? <span className="text-[11px] text-[#9A402A] dark:text-[#f0b4a4]">{error}</span> : null}
    </div>
  );
}
