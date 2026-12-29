import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useDialogLifecycle, type ReturnFocusTarget } from "../../hooks/useDialogLifecycle";
import { useExitPresence, setInertOnElement } from "../../hooks/useExitPresence";

type Props = {
  open: boolean;
  title: ReactNode;
  closeLabel: string;
  closeButtonContent?: ReactNode;
  closeButtonClassName?: string;
  backdropClassName?: string;
  panelClassName?: string;
  bodyClassName?: string;
  headerLeading?: ReactNode;
  headerMeta?: ReactNode;
  headerContent?: (titleId: string) => ReactNode;
  footer?: ReactNode;
  panelRef?: RefObject<HTMLDivElement>;
  initialFocusRef?: RefObject<HTMLElement>;
  returnFocusTo?: ReturnFocusTarget;
  closeDisabled?: boolean;
  escapeEnabled?: boolean;
  onEscape?: () => void;
  onClose: () => void;
  children: ReactNode;
};

export function DrawerShell({
  open,
  title,
  closeLabel,
  closeButtonContent = "Close",
  closeButtonClassName = "btn",
  backdropClassName,
  panelClassName,
  bodyClassName,
  headerLeading,
  headerMeta,
  headerContent,
  footer,
  panelRef: externalPanelRef,
  initialFocusRef,
  returnFocusTo,
  closeDisabled = false,
  escapeEnabled = true,
  onEscape,
  onClose,
  children,
}: Props) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const internalPanelRef = useRef<HTMLDivElement | null>(null);
  const activePanelRef = externalPanelRef ?? internalPanelRef;
  const { mounted, phase, isClosing } = useExitPresence(open, 240);

  useDialogLifecycle({
    open,
    onClose,
    onEscape,
    disabled: closeDisabled,
    escapeEnabled,
    containerRef: activePanelRef,
    initialFocusRef: initialFocusRef ?? closeBtnRef,
    returnFocusTo,
  });

  useEffect(() => {
    if (!open || typeof window === "undefined" || typeof document === "undefined") return;
    const vv = window.visualViewport;
    if (!vv) return;
    const syncViewport = () => {
      document.documentElement.style.setProperty("--vv-height", `${Math.round(vv.height)}px`);
      document.documentElement.style.setProperty("--vv-top", `${Math.round(vv.offsetTop)}px`);
    };
    syncViewport();
    vv.addEventListener("resize", syncViewport);
    vv.addEventListener("scroll", syncViewport);
    return () => {
      vv.removeEventListener("resize", syncViewport);
      vv.removeEventListener("scroll", syncViewport);
      document.documentElement.style.removeProperty("--vv-height");
      document.documentElement.style.removeProperty("--vv-top");
    };
  }, [open]);

  if (!mounted) return null;

  const content = (
    <div
      ref={(el) => setInertOnElement(el, isClosing)}
      className={`drawer-backdrop ${backdropClassName ?? ""}`.trim()}
      data-state={phase}
      aria-hidden={isClosing || undefined}
      style={isClosing ? { pointerEvents: "none" } : undefined}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isClosing && !closeDisabled) onClose();
      }}
    >
      <div
        ref={activePanelRef}
        className={`drawer-panel ${panelClassName ?? ""}`.trim()}
        data-state={phase}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="drawer-header">
          {headerContent ? (
            headerContent(titleId)
          ) : (
            <div className={headerLeading ? "header-actions" : undefined}>
              {headerLeading}
              <h2 id={titleId} className="drawer-title">
                {title}
              </h2>
              {headerMeta}
            </div>
          )}
          <button
            ref={closeBtnRef}
            type="button"
            className={closeButtonClassName}
            aria-label={closeLabel}
            disabled={closeDisabled}
            onClick={onClose}
          >
            {closeButtonContent}
          </button>
        </div>

        {bodyClassName ? <div className={bodyClassName}>{children}</div> : children}

        {footer}
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
