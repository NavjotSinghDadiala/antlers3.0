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
        className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
          isAdminMode
            ? "border-[#244B38]/35 bg-[#E9F1E7] text-[#244B38] hover:bg-[#DCE8D8] dark:border-[#7ea384]/50 dark:bg-[#3f624d]/30 dark:text-[#c4e0c9] dark:hover:bg-[#3f624d]/45"
            : "border-[#A9BCA0]/60 bg-white text-[#244B38] hover:bg-[#E9F1E7] dark:border-[#d99b52]/40 dark:bg-[#d99b52]/15 dark:text-[#ecc086] dark:hover:bg-[#d99b52]/25"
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
          ? "inline-flex items-center rounded-full border border-[#E8E8DF] bg-[#F3F3E9] p-1 dark:border-[#faf6f1]/12 dark:bg-[#16110e]"
          : "grid grid-cols-2 rounded-xl border border-[#E8E8DF] bg-[#F3F3E9] p-1 dark:border-[#faf6f1]/12 dark:bg-[#0f1210]"
      }
    >
      <button
        type="button"
        aria-pressed={!isAdminMode}
        onClick={() => handleSelectMode("user")}
        className={`relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
          !isAdminMode
            ? "text-[#29332D] dark:text-[#120f0d]"
            : "text-[#5B665E] hover:text-[#29332D] dark:text-[#a6b0a8] dark:hover:text-[#faf6f1]"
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
                ? "absolute inset-0 rounded-full bg-[#FFFFFF] shadow-xs dark:!bg-[#ecc086]"
                : "absolute inset-0 rounded-lg bg-[#FFFFFF] shadow-xs dark:!bg-[#ecc086]"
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
            ? "text-white"
            : "text-[#5B665E] hover:text-[#29332D] dark:text-[#a6b0a8] dark:hover:text-[#faf6f1]"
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
                ? "absolute inset-0 rounded-full bg-[#244B38] shadow-xs dark:bg-[#3f624d]"
                : "absolute inset-0 rounded-lg bg-[#244B38] shadow-xs dark:bg-[#3f624d]"
            }
          />
        ) : null}
        <ShieldCheck className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
        <span className="relative z-10">Admin</span>
      </button>
    </div>
  );
}
