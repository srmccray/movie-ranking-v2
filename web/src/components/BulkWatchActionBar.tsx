import { useRef, useState } from "react";
import type { BulkEditWatchesPayload } from "../api/client";
import { WATCH_FORMATS } from "../constants";
import { useExitPresence, setInertOnElement } from "../hooks/useExitPresence";
import { LoadingSpinner } from "./LoadingSpinner";
import { WatchFormatIcon } from "./WatchFormatIcon";

type Props = {
  selectedCount: number;
  busy: boolean;
  onApply: (payload: Omit<BulkEditWatchesPayload, "watch_ids">) => Promise<void>;
  onClear: () => void;
};

export function BulkWatchActionBar({ selectedCount, busy, onApply, onClear }: Props) {
  const [tagInput, setTagInput] = useState("");
  const [crewInput, setCrewInput] = useState("");
  const lastCountRef = useRef(0);
  if (selectedCount > 0) {
    lastCountRef.current = selectedCount;
  }
  const { mounted, phase, isClosing } = useExitPresence(selectedCount > 0, 180);

  if (!mounted) return null;
  const displayCount = selectedCount > 0 ? selectedCount : lastCountRef.current;

  async function submitTag() {
    const clean = tagInput.trim();
    if (!clean) return;
    await onApply({ add_tags: [clean] });
    setTagInput("");
  }

  async function submitCrew() {
    const clean = crewInput.trim();
    if (!clean) return;
    await onApply({ add_watched_with: [clean] });
    setCrewInput("");
  }

  return (
    <div
      ref={(el) => setInertOnElement(el, isClosing)}
      className="bulk-action-bar card"
      data-state={phase}
      aria-hidden={isClosing || undefined}
      style={isClosing ? { pointerEvents: "none" } : undefined}
      role="region"
      aria-label="Bulk watch actions"
    >
      <div className="bulk-bar-row">
        <strong className="bulk-bar-count">{displayCount} selected</strong>
        {busy && <LoadingSpinner size="sm" label="Applying..." inline />}

        <div className="bulk-bar-group" role="group" aria-label="Bulk set viewing format">
          {WATCH_FORMATS.map((fmt) => (
            <button
              key={fmt.value}
              type="button"
              className="btn btn-chip"
              disabled={busy}
              onClick={() => void onApply({ watch_format: fmt.value })}
            >
              <WatchFormatIcon format={fmt.value} />
              <span>{fmt.label}</span>
            </button>
          ))}
        </div>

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
            aria-label="Bulk add tag"
            placeholder="+ Tag"
            value={tagInput}
            disabled={busy}
            onChange={(e) => setTagInput(e.target.value)}
          />
          <button type="submit" className="btn btn-chip" disabled={busy || !tagInput.trim()}>
            Add Tag
          </button>
        </form>

        <form
          className="bulk-bar-inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submitCrew();
          }}
        >
          <input
            type="text"
            className="input bulk-bar-input"
            aria-label="Bulk add watched with"
            placeholder="+ Watched with"
            value={crewInput}
            disabled={busy}
            onChange={(e) => setCrewInput(e.target.value)}
          />
          <button type="submit" className="btn btn-chip" disabled={busy || !crewInput.trim()}>
            Add Crew
          </button>
        </form>

        <button
          type="button"
          className="btn btn-chip"
          disabled={busy}
          onClick={() => void onApply({ is_favorite: true })}
        >
          Mark ♥ Favorite
        </button>

        <button type="button" className="btn" disabled={busy} onClick={onClear}>
          Clear selection
        </button>
      </div>
    </div>
  );
}
