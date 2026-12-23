import { useEffect, useRef, type ReactNode } from "react";
import { useExitPresence } from "../hooks/useExitPresence";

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
  const shellRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = shellRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (el) {
      el.inert = !open || isClosing;
    }
  }, [open, isClosing, mounted]);

  if (!mounted) return null;

  return (
    <div
      ref={shellRef}
      className={`accordion-shell ${open && !isClosing ? "is-open" : ""} ${className}`.trim()}
      data-state={phase}
      aria-hidden={isClosing || undefined}
    >
      <div className="accordion-inner">{children}</div>
    </div>
  );
}
