"use client";

import { Loader2 } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";

interface GoogleSignInButtonProps {
  redirectTo?: string;
  variant?: "primary" | "outline";
  size?: "md" | "lg";
  compact?: boolean;
  className?: string;
}

function GoogleGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3a7.17 7.17 0 0 1-10.68-3.77H1.4v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.4 14.32a7.2 7.2 0 0 1 0-4.64V6.59H1.4a12 12 0 0 0 0 10.82l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.4 6.59l4 3.09A7.17 7.17 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

export function GoogleSignInButton({
  redirectTo = "/dashboard",
  variant = "primary",
  size = "md",
  compact = false,
  className = "",
}: GoogleSignInButtonProps) {
  const { isAuthenticating, authError, triggerGoogleSignIn } = useAuth();

  const sizeClass = compact
    ? "h-10 w-10 p-0"
    : size === "lg"
      ? "px-6 py-3 text-sm"
      : "px-4 py-2.5 text-sm";
  const variantClass =
    variant === "primary"
      ? "bg-[#244B38] text-white hover:bg-[#315C43] shadow-[0_10px_28px_rgba(36,75,56,0.22)] dark:bg-[#f5f3ee] dark:text-[#0b100e] dark:hover:bg-[#ecc086] dark:shadow-[0_8px_28px_rgba(217,155,82,0.2)]"
      : "border border-[#29332D]/18 bg-white text-[#29332D] hover:border-[#244B38]/45 hover:bg-[#E9F1E7] dark:border-white/15 dark:bg-white/[0.04] dark:text-[#f5f3ee] dark:hover:border-[#d99b52]/60 dark:hover:bg-white/[0.08]";

  return (
    <div className="flex w-full flex-col gap-2">
      <button
        type="button"
        onClick={() => void triggerGoogleSignIn(redirectTo)}
        disabled={isAuthenticating}
        title={compact ? "Continue with Google" : undefined}
        aria-label="Continue with Google"
        className={`inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#244B38] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-[#d99b52] dark:focus-visible:ring-offset-[#0b100e] disabled:pointer-events-none disabled:opacity-60 ${sizeClass} ${variantClass} ${className}`}
      >
        {isAuthenticating ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <GoogleGlyph />
        )}
        {!compact ? (
          <span className="truncate">
            {isAuthenticating ? "Connecting..." : "Continue with Google"}
          </span>
        ) : null}
      </button>

      {!compact && authError ? (
        <p
          role="alert"
          className="rounded-xl border border-[#E8D4B8] bg-[#FCF4E8] px-3 py-2 text-xs leading-relaxed text-[#8F5520] dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-200"
        >
          {authError}
        </p>
      ) : null}
    </div>
  );
}
