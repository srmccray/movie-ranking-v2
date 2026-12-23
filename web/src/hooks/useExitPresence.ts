import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../constants";

export type ExitPresencePhase = "closed" | "open" | "closing";

/**
 * Manages symmetric mount/exit choreography (`closed -> open -> closing -> closed`).
 * Snaps immediately to `closed` when `prefers-reduced-motion: reduce` is active.
 */
export function useExitPresence(open: boolean, exitDurationMs = 240) {
  const [phase, setPhase] = useState<ExitPresencePhase>(() => (open ? "open" : "closed"));
  const wasOpenRef = useRef(open);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      setPhase("open");
      return;
    }
    if (!wasOpenRef.current) {
      return;
    }
    wasOpenRef.current = false;
    if (prefersReducedMotion() || exitDurationMs <= 0) {
      setPhase("closed");
      return;
    }
    setPhase("closing");
    const timer = window.setTimeout(() => {
      setPhase("closed");
    }, exitDurationMs);
    return () => window.clearTimeout(timer);
  }, [open, exitDurationMs]);

  return {
    mounted: open || phase !== "closed",
    phase: open ? ("open" as const) : phase,
    isClosing: !open && phase === "closing",
  };
}

export function setInertOnElement(el: HTMLElement | null, inert: boolean): void {
  if (el) {
    (el as HTMLElement & { inert: boolean }).inert = inert;
  }
}
