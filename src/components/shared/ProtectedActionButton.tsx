"use client";

import { useRouter } from "next/navigation";
import { Lock, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { sanitizeReturnTo } from "@/features/authentication/utils/safe-redirect";

interface ProtectedActionButtonProps {
  /** Safe internal route to open once authenticated (preserves user intent) */
  href: string;
  children: ReactNode;
  variant?: "primary" | "outline" | "ghost";
  showLockWhenGuest?: boolean;
  className?: string;
  onAuthorized?: () => void;
}

const variantClasses = {
  primary:
    "bg-[#f5f3ee] text-[#0b100e] hover:bg-[#ecc086] shadow-[0_12px_36px_rgba(217,155,82,0.22)]",
  outline:
    "border border-white/15 bg-white/[0.03] text-[#f5f3ee] hover:border-[#d99b52]/60 hover:bg-white/[0.07]",
  ghost: "text-[#a3b0aa] hover:bg-white/[0.05] hover:text-[#f5f3ee]",
};

/**
 * Reusable locked-action trigger:
 * - Authenticated users proceed directly to `href` (or `onAuthorized`).
 * - Unauthenticated users trigger Firebase Google Sign-In while preserving
 *   their intended destination (`href`) and resume at that UI view after sign-in.
 * - Safety rule: returning from Google Sign-In NEVER auto-executes a sensitive
 *   mutation; the destination view must revalidate permissions, item availability,
 *   and transaction state before user confirmation.
 */
export function ProtectedActionButton({
  href,
  children,
  variant = "primary",
  showLockWhenGuest = true,
  className = "",
  onAuthorized,
}: ProtectedActionButtonProps) {
  const router = useRouter();
  const { isAuthenticated, isAuthenticating, triggerGoogleSignIn } = useAuth();

  async function handleClick() {
    const safeHref = sanitizeReturnTo(href);
    if (isAuthenticated) {
      if (onAuthorized) {
        onAuthorized();
      } else {
        router.push(safeHref);
      }
      return;
    }

    await triggerGoogleSignIn(safeHref);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isAuthenticating}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d99b52] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b100e] disabled:pointer-events-none disabled:opacity-60 ${variantClasses[variant]} ${className}`}
    >
      {isAuthenticating ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : !isAuthenticated && showLockWhenGuest ? (
        <Lock className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
