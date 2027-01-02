"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

export type HoldButtonStatus = "idle" | "holding" | "loading" | "success" | "error";

export interface HoldToConfirmButtonProps {
  /** Async or sync action invoked ONCE when the hold completes */
  onConfirm: () => Promise<void> | void;
  /** Default resting label, e.g. "Hold to Delete" */
  label: string;
  /** Optional label while holding (defaults to "Keep holding...") */
  holdingLabel?: string;
  /** Optional label while async onConfirm is running */
  loadingLabel?: string;
  /** Optional label shown briefly ONLY after onConfirm resolves */
  successLabel?: string;
  /** Optional label shown if onConfirm throws */
  errorLabel?: string;
  /** Required hold duration in milliseconds (default 1400ms) */
  durationMs?: number;
  /** Optional leading icon rendered in idle/holding states */
  icon?: ReactNode;
  /** External disabled flag */
  disabled?: boolean;
  /** External loading flag (e.g. parent busy state) */
  isLoading?: boolean;
  /** Visual variant — "espresso" (default) or "danger" (warm terracotta-espresso) */
  variant?: "espresso" | "danger";
  /** Optional size — "sm" or "md" (both maintain >= 44px touch height on mobile) */
  size?: "sm" | "md";
  /** Optional extra classes */
  className?: string;
  /** Optional test identifier */
  "data-testid"?: string;
}

/**
 * Reusable accessible Hold-to-Confirm button for high-consequence actions.
 * Deep Espresso base + Burnt Amber left-to-right progress fill + Warm Parchment label.
 * Supports mouse, touch (Pointer Events with touch-none), and keyboard (hold Enter/Space).
 */
export function HoldToConfirmButton({
  onConfirm,
  label,
  holdingLabel = "Keep holding...",
  loadingLabel = "Processing...",
  successLabel = "Confirmed",
  errorLabel = "Action failed — hold to retry",
  durationMs = 1400,
  icon,
  disabled = false,
  isLoading = false,
  variant = "espresso",
  size = "md",
  className = "",
  "data-testid": testId,
}: HoldToConfirmButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeDuration = Math.max(400, durationMs);

  const [status, setStatus] = useState<HoldButtonStatus>("idle");
  const [progress, setProgress] = useState<number>(0);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const keyHoldingRef = useRef<boolean>(false);
  const submittingRef = useRef<boolean>(false);
  const resetTimerRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);
  const onConfirmRef = useRef(onConfirm);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTimeRef.current = null;
  }, []);

  const cancelHold = useCallback(() => {
    stopRaf();
    activePointerIdRef.current = null;
    keyHoldingRef.current = false;
    if (!submittingRef.current && mountedRef.current) {
      setProgress(0);
      setStatus((prev) => (prev === "holding" ? "idle" : prev));
    }
  }, [stopRaf]);

  useEffect(() => {
    mountedRef.current = true;
    const onWindowBlur = () => cancelHold();
    window.addEventListener("blur", onWindowBlur);
    return () => {
      mountedRef.current = false;
      window.removeEventListener("blur", onWindowBlur);
      stopRaf();
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, [cancelHold, stopRaf]);

  const executeConfirm = useCallback(async () => {
    if (submittingRef.current || disabled || isLoading) return;
    submittingRef.current = true;
    stopRaf();
    activePointerIdRef.current = null;
    keyHoldingRef.current = false;

    if (mountedRef.current) {
      setProgress(100);
      setStatus("loading");
    }

    try {
      await onConfirmRef.current();
      if (!mountedRef.current) return;
      setStatus("success");
      resetTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current) {
          setStatus("idle");
          setProgress(0);
        }
      }, 1600);
    } catch {
      if (!mountedRef.current) return;
      setStatus("error");
      setProgress(0);
    } finally {
      submittingRef.current = false;
    }
  }, [disabled, isLoading, stopRaf]);

  const startHold = useCallback(() => {
    if (disabled || isLoading || submittingRef.current) return;
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    stopRaf();
    startTimeRef.current = performance.now();
    setStatus("holding");
    setProgress(0);

    const tick = (now: number) => {
      if (startTimeRef.current === null || !mountedRef.current) return;
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, (elapsed / safeDuration) * 100);
      setProgress(pct);

      if (elapsed >= safeDuration) {
        void executeConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, isLoading, safeDuration, stopRaf, executeConfirm]);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    // Only respond to primary mouse button or touch/pen contact
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (disabled || isLoading || submittingRef.current) return;

    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic environments without pointer capture
    }
    startHold();
  };

  const handlePointerEnd = (e: PointerEvent<HTMLButtonElement>) => {
    if (
      activePointerIdRef.current !== null &&
      e.pointerId !== activePointerIdRef.current
    ) {
      return;
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic environments
    }
    cancelHold();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (e.repeat || keyHoldingRef.current) return;
    keyHoldingRef.current = true;
    startHold();
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!keyHoldingRef.current) return;
    cancelHold();
  };

  const effectiveLoading = isLoading || status === "loading";
  const isDisabled = disabled || effectiveLoading;
  const pctRounded = Math.round(progress);

  const surfaceClass =
    variant === "danger"
      ? "border-[#7A3524] bg-[#361E19] text-[#F2E9DC] hover:border-[#C08045]/80 dark:border-[#A6543A]/60 dark:bg-[#2E1813]"
      : "border-[#4A3930] bg-[#2B211C] text-[#F2E9DC] hover:border-[#C08045]/80 dark:border-[#C08045]/40 dark:bg-[#241B16]";

  const sizeClass =
    size === "sm"
      ? "min-h-[44px] px-4 py-2 text-xs sm:min-h-[38px]"
      : "min-h-[44px] px-5 py-2.5 text-xs sm:text-sm";

  const activeText = effectiveLoading
    ? loadingLabel
    : status === "success"
      ? successLabel
      : status === "error"
        ? errorLabel
        : status === "holding"
          ? prefersReducedMotion
            ? `${holdingLabel} (${pctRounded}%)`
            : holdingLabel
          : label;

  return (
    <button
      type="button"
      data-testid={testId}
      data-hold-status={effectiveLoading ? "loading" : status}
      disabled={isDisabled}
      aria-busy={effectiveLoading}
      aria-label={`${label}. Press and hold for ${(safeDuration / 1000).toFixed(1)} seconds to confirm.`}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      onLostPointerCapture={() => cancelHold()}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={() => cancelHold()}
      onClick={(e) => {
        // Never trigger on ordinary click — hold completion drives onConfirm
        e.preventDefault();
      }}
      onContextMenu={(e) => {
        // Prevent mobile long-press context menu from interrupting touch hold
        e.preventDefault();
      }}
      className={`relative inline-flex touch-none select-none cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full border font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C08045] disabled:cursor-not-allowed disabled:opacity-55 ${surfaceClass} ${sizeClass} ${
        status === "holding" && !prefersReducedMotion
          ? "scale-[0.985] shadow-[0_0_22px_-4px_rgba(192,128,69,0.65)]"
          : "shadow-xs"
      } ${className}`}
    >
      {/* Burnt Amber Left-to-Right Fill Layer */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-[#C08045] via-[#CE8D50] to-[#D99B58]"
        style={{
          width: `${progress}%`,
          transition: status === "holding" ? "none" : "width 180ms ease-out",
        }}
      />

      {/* Foreground Icon + Warm Parchment Label */}
      <span className="relative z-10 inline-flex items-center gap-2 text-[#F2E9DC] drop-shadow-[0_1px_1px_rgba(21,16,13,0.45)]">
        {effectiveLoading ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
        ) : status === "success" ? (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : status === "error" ? (
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#F4B4A2]" aria-hidden="true" />
        ) : icon ? (
          <span className="shrink-0" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span>{activeText}</span>
      </span>
    </button>
  );
}
