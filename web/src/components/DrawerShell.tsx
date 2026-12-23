import { useId, useRef, type ReactNode } from "react";
import { useDialogLifecycle, type ReturnFocusTarget } from "../hooks/useDialogLifecycle";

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
  returnFocusTo?: ReturnFocusTarget;
  escapeEnabled?: boolean;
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
  returnFocusTo,
  escapeEnabled = true,
  onClose,
  children,
}: Props) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useDialogLifecycle({
    open,
    onClose,
    escapeEnabled,
    initialFocusRef: closeBtnRef,
    returnFocusTo,
  });

  if (!open) return null;

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`drawer-panel ${panelClassName ?? ""}`.trim()}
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
}
