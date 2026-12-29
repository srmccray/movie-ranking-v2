import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "../../constants";
import { useExitPresence } from "../../hooks/useExitPresence";

type Props = {
  open: boolean;
  durationMs?: number;
  className?: string;
  children: ReactNode;
};

export function AnimatedAccordion({
  open,
  durationMs = 220,
  className = "",
  children,
}: Props) {
  const { mounted, phase, isClosing } = useExitPresence(open, durationMs);
  const [settled, setSettled] = useState(() => open);
  const shellRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = shellRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (el) {
      el.inert = !open || isClosing;
    }
  }, [open, isClosing, mounted]);

  useEffect(() => {
    if (!open || isClosing) {
      setSettled(false);
      return;
    }
    if (prefersReducedMotion() || durationMs <= 0) {
      setSettled(true);
      return;
    }
    const timer = window.setTimeout(() => setSettled(true), durationMs);
    return () => window.clearTimeout(timer);
  }, [open, isClosing, durationMs]);

  if (!mounted) return null;

  return (
    <div
      ref={shellRef}
      className={`accordion-shell ${open && !isClosing ? "is-open" : ""} ${open && !isClosing && settled ? "is-settled" : ""} ${className}`.trim()}
      data-state={phase}
      aria-hidden={isClosing || undefined}
    >
      <div className="accordion-inner">{children}</div>
    </div>
  );
}
