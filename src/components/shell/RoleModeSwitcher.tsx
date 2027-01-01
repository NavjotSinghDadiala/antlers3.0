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
  /** Optional tone hint; defaults to automatic theme-aware styling */
  tone?: "auto" | "dark" | "light";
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
  tone = "auto",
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
        className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
          isAdminMode
            ? "border-[#C08045]/60 bg-[#C08045]/20 text-[#F2E9DC] hover:bg-[#C08045]/30"
            : "border-[#4A3930] bg-[#362820] text-[#E5AA6B] hover:bg-[#42332B]"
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

  const isPill = tone === "light";

  return (
    <div
      role="group"
      aria-label="Workspace Mode Switcher"
      className={
        isPill
          ? "inline-flex items-center rounded-full border border-[#DFD2C0] bg-[#F2E9DC] p-1 dark:border-[#F2E9DC]/12 dark:bg-[#1B1410]"
          : "grid grid-cols-2 rounded-xl border border-[#4A3930] bg-[#211814] p-1 dark:border-[#F2E9DC]/12 dark:bg-[#140E0B]"
      }
    >
      <button
        type="button"
        aria-pressed={!isAdminMode}
        onClick={() => handleSelectMode("user")}
        className={`relative inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
          !isAdminMode
            ? "text-[#2B211C]"
            : isPill
              ? "text-[#6E5C4F] hover:text-[#2B211C] dark:text-[#CBBBA8] dark:hover:text-[#F2E9DC]"
              : "text-[#CBBBA8] hover:text-[#F2E9DC]"
        }`}
      >
        {!isAdminMode ? (
          <motion.span
            layoutId={`antlers-role-thumb-${tone}`}
            transition={
              prefersReducedMotion ? { duration: 0.1 } : ANTLERS_SIDEBAR_SPRING
            }
            className={
              isPill
                ? "absolute inset-0 rounded-full bg-[#FBF7F0] shadow-xs dark:!bg-[#C08045]"
                : "absolute inset-0 rounded-lg bg-[#F2E9DC] shadow-xs"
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
        className={`relative inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
          isAdminMode
            ? "text-[#F2E9DC]"
            : isPill
              ? "text-[#6E5C4F] hover:text-[#2B211C] dark:text-[#CBBBA8] dark:hover:text-[#F2E9DC]"
              : "text-[#CBBBA8] hover:text-[#F2E9DC]"
        }`}
      >
        {isAdminMode ? (
          <motion.span
            layoutId={`antlers-role-thumb-${tone}`}
            transition={
              prefersReducedMotion ? { duration: 0.1 } : ANTLERS_SIDEBAR_SPRING
            }
            className={
              isPill
                ? "absolute inset-0 rounded-full bg-[#2B211C] shadow-xs dark:bg-[#C08045]"
                : "absolute inset-0 rounded-lg bg-[#C08045] shadow-xs"
            }
          />
        ) : null}
        <ShieldCheck className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
        <span className="relative z-10">Admin</span>
      </button>
    </div>
  );
}
