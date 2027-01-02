import { describe, expect, it, vi } from "vitest";
import {
  focusInitialLightboxTarget,
  getFocusableElements,
  handleLightboxKeyDown,
  isElementFocusable,
  restoreFocusSafely,
  type DialogContainerLike,
  type FocusableLike,
} from "@/components/ui/lightbox-focus";

function makeFocusable(
  overrides: Partial<FocusableLike> & {
    attrs?: Record<string, string | null>;
  } = {}
): FocusableLike & { focusMock: ReturnType<typeof vi.fn> } {
  const focusMock = vi.fn();
  const attrs = overrides.attrs ?? {};
  return {
    isConnected: overrides.isConnected ?? true,
    disabled: overrides.disabled ?? false,
    hasAttribute: (name: string) => Object.prototype.hasOwnProperty.call(attrs, name),
    getAttribute: (name: string) => attrs[name] ?? null,
    focus: overrides.focus ?? focusMock,
    focusMock,
  };
}

function makeDialog(elements: FocusableLike[]): DialogContainerLike & {
  focusMock: ReturnType<typeof vi.fn>;
} {
  const focusMock = vi.fn();
  return {
    isConnected: true,
    focus: focusMock,
    focusMock,
    querySelectorAll: () => elements,
    contains: (node: unknown) => elements.includes(node as FocusableLike),
  };
}

describe("ItemImageLightbox keyboard focus trap, Escape dismissal, and safe focus restoration", () => {
  it("moves initial focus to close button when available, falling back to dialog container", () => {
    const closeBtn = makeFocusable();
    const dialog = makeDialog([closeBtn]);

    expect(focusInitialLightboxTarget(closeBtn, dialog)).toBe(true);
    expect(closeBtn.focusMock).toHaveBeenCalledTimes(1);
    expect(dialog.focusMock).not.toHaveBeenCalled();

    const disabledClose = makeFocusable({ disabled: true });
    expect(focusInitialLightboxTarget(disabledClose, dialog)).toBe(true);
    expect(dialog.focusMock).toHaveBeenCalledTimes(1);
  });

  it("dismisses on Escape and prevents default browser handling", () => {
    const closeBtn = makeFocusable();
    const dialog = makeDialog([closeBtn]);
    const onClose = vi.fn();
    const preventDefault = vi.fn();

    handleLightboxKeyDown(
      { key: "Escape", shiftKey: false, preventDefault },
      { dialog, activeElement: closeBtn, onClose }
    );

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps Tab and Shift+Tab locked on the close button when it is the only focusable element", () => {
    const closeBtn = makeFocusable();
    const dialog = makeDialog([closeBtn]);
    const onClose = vi.fn();

    const preventTab = vi.fn();
    handleLightboxKeyDown(
      { key: "Tab", shiftKey: false, preventDefault: preventTab },
      { dialog, activeElement: closeBtn, onClose }
    );
    expect(preventTab).toHaveBeenCalledTimes(1);
    expect(closeBtn.focusMock).toHaveBeenCalledTimes(1);

    const preventShiftTab = vi.fn();
    handleLightboxKeyDown(
      { key: "Tab", shiftKey: true, preventDefault: preventShiftTab },
      { dialog, activeElement: closeBtn, onClose }
    );
    expect(preventShiftTab).toHaveBeenCalledTimes(1);
    expect(closeBtn.focusMock).toHaveBeenCalledTimes(2);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("wraps Tab forward (last -> first) and Shift+Tab backward (first -> last) with multiple focusable controls", () => {
    const first = makeFocusable();
    const middle = makeFocusable();
    const last = makeFocusable();
    const dialog = makeDialog([first, middle, last]);
    const onClose = vi.fn();

    // Tab on middle element lets native focus advance without preventDefault
    const preventMiddle = vi.fn();
    handleLightboxKeyDown(
      { key: "Tab", shiftKey: false, preventDefault: preventMiddle },
      { dialog, activeElement: middle, onClose }
    );
    expect(preventMiddle).not.toHaveBeenCalled();

    // Tab on last wraps to first
    const preventForwardWrap = vi.fn();
    handleLightboxKeyDown(
      { key: "Tab", shiftKey: false, preventDefault: preventForwardWrap },
      { dialog, activeElement: last, onClose }
    );
    expect(preventForwardWrap).toHaveBeenCalledTimes(1);
    expect(first.focusMock).toHaveBeenCalledTimes(1);

    // Shift+Tab on first wraps to last
    const preventBackwardWrap = vi.fn();
    handleLightboxKeyDown(
      { key: "Tab", shiftKey: true, preventDefault: preventBackwardWrap },
      { dialog, activeElement: first, onClose }
    );
    expect(preventBackwardWrap).toHaveBeenCalledTimes(1);
    expect(last.focusMock).toHaveBeenCalledTimes(1);
  });

  it("pulls focus back into the dialog if activeElement drifted outside, and falls back to dialog when 0 focusables exist", () => {
    const first = makeFocusable();
    const last = makeFocusable();
    const outsideTrigger = makeFocusable();
    const dialog = makeDialog([first, last]);
    const onClose = vi.fn();

    const preventTab = vi.fn();
    handleLightboxKeyDown(
      { key: "Tab", shiftKey: false, preventDefault: preventTab },
      { dialog, activeElement: outsideTrigger, onClose }
    );
    expect(preventTab).toHaveBeenCalledTimes(1);
    expect(first.focusMock).toHaveBeenCalledTimes(1);

    const preventShiftTab = vi.fn();
    handleLightboxKeyDown(
      { key: "Tab", shiftKey: true, preventDefault: preventShiftTab },
      { dialog, activeElement: outsideTrigger, onClose }
    );
    expect(preventShiftTab).toHaveBeenCalledTimes(1);
    expect(last.focusMock).toHaveBeenCalledTimes(1);

    // Empty dialog focuses container itself
    const emptyDialog = makeDialog([]);
    const preventEmpty = vi.fn();
    handleLightboxKeyDown(
      { key: "Tab", shiftKey: false, preventDefault: preventEmpty },
      { dialog: emptyDialog, activeElement: outsideTrigger, onClose }
    );
    expect(preventEmpty).toHaveBeenCalledTimes(1);
    expect(emptyDialog.focusMock).toHaveBeenCalledTimes(1);
  });

  it("filters out disabled, hidden, and aria-hidden elements from focusable candidates", () => {
    const valid = makeFocusable();
    const disabled = makeFocusable({ disabled: true });
    const hidden = makeFocusable({ attrs: { hidden: "" } });
    const ariaHidden = makeFocusable({ attrs: { "aria-hidden": "true" } });
    const detached = makeFocusable({ isConnected: false });

    const dialog = makeDialog([valid, disabled, hidden, ariaHidden, detached]);
    const result = getFocusableElements(dialog);

    expect(result).toEqual([valid]);
    expect(isElementFocusable(valid)).toBe(true);
    expect(isElementFocusable(disabled)).toBe(false);
    expect(isElementFocusable(hidden)).toBe(false);
    expect(isElementFocusable(ariaHidden)).toBe(false);
    expect(isElementFocusable(detached)).toBe(false);
  });

  it("restores focus to original trigger when mounted & focusable, and no-ops safely when unmounted or disabled", () => {
    const activeTrigger = makeFocusable({ isConnected: true });
    expect(restoreFocusSafely(activeTrigger)).toBe(true);
    expect(activeTrigger.focusMock).toHaveBeenCalledTimes(1);

    // Trigger unmounted while lightbox was open
    const unmountedTrigger = makeFocusable({ isConnected: false });
    expect(restoreFocusSafely(unmountedTrigger)).toBe(false);
    expect(unmountedTrigger.focusMock).not.toHaveBeenCalled();

    // Trigger disabled while lightbox was open
    const disabledTrigger = makeFocusable({ isConnected: true, disabled: true });
    expect(restoreFocusSafely(disabledTrigger)).toBe(false);
    expect(disabledTrigger.focusMock).not.toHaveBeenCalled();

    // Null / undefined trigger
    expect(restoreFocusSafely(null)).toBe(false);
    expect(restoreFocusSafely(undefined)).toBe(false);
  });
});
