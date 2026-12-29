import { useRef, useState } from "react";
import { setInertOnElement, useExitPresence } from "../../hooks/useExitPresence";
import { LoadingSpinner } from "../common/LoadingSpinner";

export type BulkWatchlistOperation = {
  add_recommended_by?: string[];
  add_tags?: string[];
  delete?: boolean;
};

type Props = {
  selectedCount: number;
  busy: boolean;
  onApply: (payload: BulkWatchlistOperation) => Promise<void>;
  onClear: () => void;
};

export function BulkWatchlistActionBar({ selectedCount, busy, onApply, onClear }: Props) {
  const [recommenderInput, setRecommenderInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const lastCountRef = useRef(0);
  if (selectedCount > 0) {
    lastCountRef.current = selectedCount;
  }
  const { mounted, phase, isClosing } = useExitPresence(selectedCount > 0, 180);

  if (!mounted) return null;
  const displayCount = selectedCount > 0 ? selectedCount : lastCountRef.current;

  async function submitRecommender() {
    const clean = recommenderInput.trim();
    if (!clean) return;
    await onApply({ add_recommended_by: [clean] });
    setRecommenderInput("");
  }

  async function submitTag() {
    const clean = tagInput.trim();
    if (!clean) return;
    await onApply({ add_tags: [clean] });
    setTagInput("");
  }

  return (
    <div
      ref={(el) => setInertOnElement(el, isClosing)}
      className="bulk-action-bar card"
      data-state={phase}
      aria-hidden={isClosing || undefined}
      style={isClosing ? { pointerEvents: "none" } : undefined}
      role="region"
      aria-label="Bulk watchlist actions"
    >
      <div className="bulk-bar-row">
        <strong className="bulk-bar-count">{displayCount} selected</strong>
        {busy && <LoadingSpinner size="sm" label="Applying..." inline />}

        <form
          className="bulk-bar-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submitRecommender();
          }}
        >
          <input
            type="text"
            className="input bulk-bar-input"
            aria-label="Bulk add recommender"
            placeholder="+ Recommender…"
            value={recommenderInput}
            disabled={busy}
            onChange={(e) => setRecommenderInput(e.target.value)}
          />
          <button type="submit" className="btn btn-chip" disabled={busy || !recommenderInput.trim()}>
            Add Person
          </button>
        </form>

        <form
          className="bulk-bar-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submitTag();
          }}
        >
          <input
            type="text"
            className="input bulk-bar-input"
            aria-label="Bulk add watchlist tag"
            placeholder="+ Add tag…"
            value={tagInput}
            disabled={busy}
            onChange={(e) => setTagInput(e.target.value)}
          />
          <button type="submit" className="btn btn-chip" disabled={busy || !tagInput.trim()}>
            Add Tag
          </button>
        </form>

        {confirmDelete ? (
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-chip btn-danger"
              disabled={busy}
              onClick={() => {
                setConfirmDelete(false);
                void onApply({ delete: true });
              }}
            >
              Confirm Remove
            </button>
            <button
              type="button"
              className="btn btn-chip"
              disabled={busy}
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-chip btn-danger"
            disabled={busy}
            onClick={() => setConfirmDelete(true)}
          >
            Remove Selected
          </button>
        )}

        <button type="button" className="btn btn-chip" onClick={onClear} disabled={busy}>
          Clear
        </button>
      </div>
    </div>
  );
}
