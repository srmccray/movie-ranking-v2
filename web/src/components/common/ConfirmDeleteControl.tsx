import { useEffect, useState } from "react";
import { LoadingSpinner } from "./LoadingSpinner";

type Props = {
  disabled?: boolean;
  className?: string;
  confirmGroupClassName?: string;
  onConfirmDelete: () => Promise<void>;
  onError?: (msg: string) => void;
};

export function ConfirmDeleteControl({
  disabled = false,
  className = "",
  confirmGroupClassName = "header-actions",
  onConfirmDelete,
  onError,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!confirming || deleting || disabled) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setConfirming(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirming, deleting, disabled]);

  async function handleConfirm() {
    setDeleting(true);
    try {
      await onConfirmDelete();
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Failed to delete watch");
      setConfirming(false);
    } finally {
      setDeleting(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        className={`btn btn-ghost-danger ${className}`.trim()}
        disabled={disabled || deleting}
        onClick={() => setConfirming(true)}
      >
        Delete
      </button>
    );
  }

  return (
    <span className={confirmGroupClassName}>
      <button
        type="button"
        className="btn btn-danger"
        disabled={disabled || deleting}
        onClick={() => void handleConfirm()}
      >
        {deleting ? <LoadingSpinner size="sm" label="Deleting..." inline /> : "Confirm Delete"}
      </button>
      <button
        type="button"
        className="btn"
        disabled={disabled || deleting}
        onClick={() => setConfirming(false)}
      >
        Cancel
      </button>
    </span>
  );
}
