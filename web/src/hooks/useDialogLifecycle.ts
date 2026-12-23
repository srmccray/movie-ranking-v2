import { useEffect, useRef, type RefObject } from "react";

export type ReturnFocusTarget =
  | HTMLElement
  | RefObject<HTMLElement>
  | null
  | undefined;

let bodyLockCount = 0;
let prevBodyOverflow = "";
let prevBodyPaddingRight = "";

function resolveFocusTarget(target: ReturnFocusTarget): HTMLElement | null {
  if (!target) return null;
  if ("current" in target) return target.current;
  return target;
}

function focusSafely(el: HTMLElement | null): void {
  if (!el) return;
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.closest('[aria-hidden="true"], [inert]'),
  );
}

type Params = {
  open: boolean;
  onClose: () => void;
  onEscape?: () => void;
  disabled?: boolean;
  escapeEnabled?: boolean;
  containerRef?: RefObject<HTMLElement>;
  initialFocusRef?: RefObject<HTMLElement>;
  returnFocusTo?: ReturnFocusTarget;
};

/**
 * Shared accessible dialog lifecycle:
 * - Reference-counted `document.body.style.overflow = "hidden"` scroll lock with scrollbar compensation
 * - `Escape` key dismissal (or custom `onEscape` handler)
 * - `Tab` / `Shift+Tab` focus containment inside `containerRef`
 * - `preventScroll` initial focus entry & ref-safe focus restoration on close
 */
export function useDialogLifecycle({
  open,
  onClose,
  onEscape,
  disabled = false,
  escapeEnabled = true,
  containerRef,
  initialFocusRef,
  returnFocusTo,
}: Params): void {
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    if (bodyLockCount === 0) {
      prevBodyOverflow = document.body.style.overflow;
      prevBodyPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth =
        typeof window !== "undefined"
          ? window.innerWidth - document.documentElement.clientWidth
          : 0;
      if (scrollbarWidth > 0) {
        const computedRight = parseFloat(
          window.getComputedStyle(document.body).paddingRight || "0",
        );
        document.body.style.paddingRight = `${computedRight + scrollbarWidth}px`;
      }
      document.body.style.overflow = "hidden";
    }
    bodyLockCount += 1;
    return () => {
      bodyLockCount = Math.max(0, bodyLockCount - 1);
      if (bodyLockCount === 0) {
        document.body.style.overflow = prevBodyOverflow;
        document.body.style.paddingRight = prevBodyPaddingRight;
      }
    };
  }, [open]);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      focusSafely(initialFocusRef?.current ?? null);
    } else if (!open && wasOpenRef.current) {
      focusSafely(resolveFocusTarget(returnFocusTo));
    }
    wasOpenRef.current = open;
  }, [open, initialFocusRef, returnFocusTo]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && escapeEnabled && !disabled) {
        e.preventDefault();
        (onEscape ?? onClose)();
        return;
      }
      if (e.key === "Tab" && containerRef?.current) {
        const container = containerRef.current;
        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !container.contains(active)) {
            e.preventDefault();
            focusSafely(last);
          }
        } else if (!active || active === last || !container.contains(active)) {
          e.preventDefault();
          focusSafely(first);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, escapeEnabled, disabled, onClose, onEscape, containerRef]);
}
