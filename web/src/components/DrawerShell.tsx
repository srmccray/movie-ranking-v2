import { useId, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useDialogLifecycle, type ReturnFocusTarget } from "../hooks/useDialogLifecycle";
import { useExitPresence, setInertOnElement } from "../hooks/useExitPresence";

type Props = {
  open: boolean;
  title: ReactNode;
  closeLabel: string;
  closeButtonContent?: ReactNode;
  closeButtonClassName?: string;
  panelClassName?: string;
  bodyClassName?: string;
  headerLeading?: ReactNode;
  headerMeta?: ReactNode;
  footer?: ReactNode;
  panelRef?: RefObject<HTMLDivElement>;
  returnFocusTo?: ReturnFocusTarget;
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
  panelClassName,
  bodyClassName,
  headerLeading,
  headerMeta,
  footer,
  panelRef: externalPanelRef,
  returnFocusTo,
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
    escapeEnabled,
    containerRef: activePanelRef,
    initialFocusRef: closeBtnRef,
    returnFocusTo,
  });

  if (!mounted) return null;

  const content = (
    <div
      ref={(el) => setInertOnElement(el, isClosing)}
      className="drawer-backdrop"
      data-state={phase}
      aria-hidden={isClosing || undefined}
      style={isClosing ? { pointerEvents: "none" } : undefined}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isClosing) onClose();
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
          <div className={headerLeading ? "header-actions" : undefined}>
            {headerLeading}
            <h2 id={titleId} className="drawer-title">
              {title}
            </h2>
            {headerMeta}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className={closeButtonClassName}
            aria-label={closeLabel}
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
