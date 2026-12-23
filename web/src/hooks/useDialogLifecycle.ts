import { useEffect, useRef, type RefObject } from "react";

export type ReturnFocusTarget =
  | HTMLElement
  | RefObject<HTMLElement>
  | null
  | undefined;

let bodyLockCount = 0;
let prevBodyOverflow = "";

function resolveFocusTarget(target: ReturnFocusTarget): HTMLElement | null {
  if (!target) return null;
  if ("current" in target) return target.current;
  return target;
}

type Params = {
  open: boolean;
  onClose: () => void;
  disabled?: boolean;
  escapeEnabled?: boolean;
  initialFocusRef?: RefObject<HTMLElement>;
  returnFocusTo?: ReturnFocusTarget;
};

/**
 * Shared accessible dialog lifecycle:
 * - Reference-counted `document.body.style.overflow = "hidden"` scroll lock
 * - `Escape` key dismissal
 * - Initial focus entry & ref-safe focus restoration on close
 */
export function useDialogLifecycle({
  open,
  onClose,
  disabled = false,
  escapeEnabled = true,
  initialFocusRef,
  returnFocusTo,
}: Params): void {
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    if (bodyLockCount === 0) {
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    bodyLockCount += 1;
    return () => {
      bodyLockCount = Math.max(0, bodyLockCount - 1);
      if (bodyLockCount === 0) {
        document.body.style.overflow = prevBodyOverflow;
      }
    };
  }, [open]);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      initialFocusRef?.current?.focus();
    } else if (!open && wasOpenRef.current) {
      resolveFocusTarget(returnFocusTo)?.focus();
    }
    wasOpenRef.current = open;
  }, [open, initialFocusRef, returnFocusTo]);

  useEffect(() => {
    if (!open || !escapeEnabled || disabled) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, escapeEnabled, disabled, onClose]);
}
