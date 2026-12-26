"use client";

import { LogOut, Loader2 } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";

export function SignOutButton({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { isSigningOut, signOut } = useAuth();

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={isSigningOut}
      title={compact ? "Sign out" : undefined}
      aria-label="Sign out"
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E8E8DF] bg-white text-xs font-semibold text-[#29332D] transition hover:border-[#244B38]/40 hover:bg-[#E9F1E7] dark:border-white/15 dark:bg-white/[0.04] dark:text-[#f5f3ee] dark:hover:border-amber-400/50 dark:hover:bg-white/[0.08] disabled:opacity-50 ${
        compact ? "h-9 w-9 p-0" : "px-3.5 py-2"
      } ${className}`}
    >
      {isSigningOut ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <LogOut className="h-3.5 w-3.5" />
      )}
      {!compact ? <span>{isSigningOut ? "Signing out..." : "Sign out"}</span> : null}
    </button>
  );
}
