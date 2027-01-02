export const LIGHTBOX_FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export interface FocusableLike {
  isConnected?: boolean;
  disabled?: boolean;
  tabIndex?: number;
  hasAttribute?: (name: string) => boolean;
  getAttribute?: (name: string) => string | null;
  focus: () => void;
}

export interface DialogContainerLike extends FocusableLike {
  querySelectorAll: (selector: string) => ArrayLike<FocusableLike>;
  contains: (other: Node | null) => boolean;
}

/**
 * Checks whether an element is still attached to the DOM and safely focusable.
 */
export function isElementFocusable(
  el: FocusableLike | null | undefined
): el is FocusableLike {
  if (!el || typeof el.focus !== "function") return false;
  if (el.isConnected === false) return false;
  if (el.disabled === true) return false;
  if (el.hasAttribute?.("hidden") || el.hasAttribute?.("disabled")) return false;
  if (el.getAttribute?.("aria-hidden") === "true") return false;
  return true;
}

/**
 * Returns all currently focusable descendants within a dialog container.
 */
export function getFocusableElements(
  container: DialogContainerLike | null | undefined
): FocusableLike[] {
  if (!container) return [];
  const nodes = Array.from(
    container.querySelectorAll(LIGHTBOX_FOCUSABLE_SELECTOR)
  );
  return nodes.filter((el) => isElementFocusable(el));
}

/**
 * Handles Escape dismissal and Tab / Shift+Tab focus trapping inside the lightbox dialog.
 */
export function handleLightboxKeyDown(
  event: Pick<KeyboardEvent, "key" | "shiftKey" | "preventDefault">,
  options: {
    dialog: DialogContainerLike | null;
    activeElement: Element | FocusableLike | null;
    onClose: () => void;
  }
): void {
  if (event.key === "Escape") {
    event.preventDefault();
    options.onClose();
    return;
  }

  if (event.key !== "Tab") return;

  const { dialog, activeElement } = options;
  if (!dialog) return;

  const focusables = getFocusableElements(dialog);
  if (focusables.length === 0) {
    event.preventDefault();
    dialog.focus();
    return;
  }

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const isInsideDialog = dialog.contains(activeElement as Node | null);

  if (focusables.length === 1) {
    event.preventDefault();
    first.focus();
    return;
  }

  if (event.shiftKey) {
    if (!isInsideDialog || activeElement === first) {
      event.preventDefault();
      last.focus();
    }
    return;
  }

  if (!isInsideDialog || activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Moves initial keyboard focus into the lightbox (preferred control first, dialog fallback).
 */
export function focusInitialLightboxTarget(
  preferredTarget: FocusableLike | null | undefined,
  dialogFallback: FocusableLike | null | undefined
): boolean {
  if (isElementFocusable(preferredTarget)) {
    preferredTarget.focus();
    return true;
  }
  if (isElementFocusable(dialogFallback)) {
    dialogFallback.focus();
    return true;
  }
  return false;
}

/**
 * Safely restores focus to the trigger element if it is still mounted and focusable.
 * Returns true if focus was restored, false otherwise.
 */
export function restoreFocusSafely(
  previousEl: FocusableLike | null | undefined
): boolean {
  if (!isElementFocusable(previousEl)) return false;
  try {
    previousEl.focus();
    return true;
  } catch {
    return false;
  }
}
