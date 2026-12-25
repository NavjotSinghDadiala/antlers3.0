"use client";

import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ShieldCheck, User } from "lucide-react";
import { useAuth } from "@/features/authentication/context/AuthContext";
import { ANTLERS_SIDEBAR_SPRING } from "@/lib/motion/presets";

const MODE_STORAGE_KEY = "antlers_workspace_mode";

interface RoleModeSwitcherProps {
  /** Compact icon-only toggle for collapsed sidebar rail */
  compact?: boolean;
  /** Light variant for warm-ivory dashboard headers; dark variant for sidebar */
  tone?: "dark" | "light";
  onSwitch?: () => void;
}

/**
 * Boundless-inspired User / Admin Mode Switcher.
 * Rendered ONLY when `user.isAdmin` is true (verified server-side against the
 * two-email allowlist). Switching navigates between /dashboard and /admin
 * without signing out; the server always revalidates admin authorization.
 */
export function RoleModeSwitcher({
  compact = false,
  tone = "dark",
  onSwitch,
}: RoleModeSwitcherProps) {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  if (!user?.isAdmin) {
    return null;
  }

  const isAdminMode = pathname.startsWith("/admin");

  const handleSelectMode = (target: "user" | "admin") => {
    try {
      window.sessionStorage.setItem(MODE_STORAGE_KEY, target);
    } catch {
      // Ignore restricted storage
    }
    onSwitch?.();
    if (target === "admin" && !isAdminMode) {
      router.push("/admin");
    } else if (target === "user" && isAdminMode) {
      router.push("/dashboard");
    }
  };

  if (compact) {
    const nextMode = isAdminMode ? "user" : "admin";
    return (
      <button
        type="button"
        onClick={() => handleSelectMode(nextMode)}
        title={
          isAdminMode
            ? "Admin Mode active — switch to User Mode"
            : "User Mode active — switch to Admin Mode"
        }
        aria-label={
          isAdminMode ? "Switch to User Mode" : "Switch to Admin Mode"
        }
        className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
          isAdminMode
            ? "border-[#7ea384]/50 bg-[#3f624d]/30 text-[#c4e0c9] hover:bg-[#3f624d]/45"
            : "border-[#d99b52]/40 bg-[#d99b52]/15 text-[#ecc086] hover:bg-[#d99b52]/25"
        }`}
      >
        {isAdminMode ? (
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        ) : (
          <User className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    );
  }

  const containerClass =
    tone === "light"
      ? "inline-flex items-center rounded-full border border-[#dfd8cc] bg-[#efebe3] p-1"
      : "grid grid-cols-2 rounded-xl border border-[#faf6f1]/12 bg-[#0f1210] p-1";

  return (
    <div
      role="group"
      aria-label="Workspace Mode Switcher"
      className={containerClass}
    >
      <button
        type="button"
        aria-pressed={!isAdminMode}
        onClick={() => handleSelectMode("user")}
        className={`relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
          !isAdminMode
            ? tone === "light"
              ? "text-[#1a1d1a]"
              : "text-[#120f0d]"
            : tone === "light"
              ? "text-[#636059] hover:text-[#1a1d1a]"
              : "text-[#a6b0a8] hover:text-[#faf6f1]"
        }`}
      >
        {!isAdminMode ? (
          <motion.span
            layoutId={`antlers-role-thumb-${tone}`}
            transition={
              prefersReducedMotion ? { duration: 0.1 } : ANTLERS_SIDEBAR_SPRING
            }
            className={
              tone === "light"
                ? "absolute inset-0 rounded-full bg-white shadow-sm"
                : "absolute inset-0 rounded-lg bg-[#ecc086]"
            }
          />
        ) : null}
        <User className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
        <span className="relative z-10">User</span>
      </button>

      <button
        type="button"
        aria-pressed={isAdminMode}
        onClick={() => handleSelectMode("admin")}
        className={`relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
          isAdminMode
            ? "text-[#f8f6f2]"
            : tone === "light"
              ? "text-[#636059] hover:text-[#1a1d1a]"
              : "text-[#a6b0a8] hover:text-[#faf6f1]"
        }`}
      >
        {isAdminMode ? (
          <motion.span
            layoutId={`antlers-role-thumb-${tone}`}
            transition={
              prefersReducedMotion ? { duration: 0.1 } : ANTLERS_SIDEBAR_SPRING
            }
            className={
              tone === "light"
                ? "absolute inset-0 rounded-full bg-[#24382c] shadow-sm"
                : "absolute inset-0 rounded-lg bg-[#3f624d]"
            }
          />
        ) : null}
        <ShieldCheck className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
        <span className="relative z-10">Admin</span>
      </button>
    </div>
  );
}
