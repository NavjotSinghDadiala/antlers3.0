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
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#DFD2C0] bg-[#FBF7F0] text-xs font-semibold text-[#2B211C] transition hover:border-[#C08045]/60 hover:bg-white active:scale-[0.98] dark:border-[#F2E9DC]/15 dark:bg-[#F2E9DC]/[0.05] dark:text-[#F2E9DC] dark:hover:border-[#C08045]/55 dark:hover:bg-[#F2E9DC]/[0.1] disabled:opacity-50 ${
        compact ? "h-11 w-11 p-0" : "min-h-[44px] px-4 py-2"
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
