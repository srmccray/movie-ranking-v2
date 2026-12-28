import { useState, type MouseEvent } from "react";
import { api, type WatchlistItem } from "../api/client";
import { formatRuntime, todayDateInput } from "../constants";
import { PosterArtwork } from "./PosterArtwork";
import { WatchPillsRow } from "./WatchPillsRow";

type Props = {
  item: WatchlistItem;
  selected: boolean;
  onToggleSelect: (watchlistId: string, shiftKey: boolean) => void;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
  onLogWatch: (item: WatchlistItem, triggerEl: HTMLElement) => void;
  onUpdated: () => Promise<void>;
};

export function CompactWatchlistRow({
  item,
  selected,
  onToggleSelect,
  onInspectMovie,
  onLogWatch,
  onUpdated,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [recDate, setRecDate] = useState(item.recommended_at.slice(0, 10));
  const [recByText, setRecByText] = useState((item.recommended_by ?? []).join(", "));
  const [tagsText, setTagsText] = useState((item.tags ?? []).join(", "));
  const [notes, setNotes] = useState(item.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);

  const runtimeLabel = formatRuntime(item.runtime_minutes);

  function startEdit() {
    setRecDate(item.recommended_at.slice(0, 10));
    setRecByText((item.recommended_by ?? []).join(", "));
    setTagsText((item.tags ?? []).join(", "));
    setNotes(item.notes ?? "");
    setRowError(null);
    setEditing(true);
  }

  async function saveQuickEdit() {
    setSaving(true);
    setRowError(null);
    try {
      const recommended_by = recByText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const tags = tagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await api.editWatchlistItem(item.id, {
        recommended_at: recDate ? `${recDate}T12:00:00Z` : undefined,
        recommended_by,
        tags,
        notes: notes.trim() || null,
      });
      setEditing(false);
      await onUpdated();
    } catch (err) {
      setRowError(err instanceof Error ? err.message : "Failed to save recommendation");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className={`compact-watch-row ${selected ? "is-selected" : ""}`}
      role="listitem"
    >
      <label className="compact-check" title="Select for bulk actions">
        <input
          type="checkbox"
          checked={selected}
          aria-label={`Select ${item.title}`}
          onChange={() => {}}
          onClick={(e: MouseEvent<HTMLInputElement>) => {
            onToggleSelect(item.id, e.shiftKey);
          }}
        />
      </label>

      <PosterArtwork
        posterUrl={item.poster_url}
        title={item.title}
        size="sm"
      />

      <div className="compact-main">
        <div className="compact-title-line">
          <button
            type="button"
            className="btn-link compact-title-btn"
            onClick={(e) => onInspectMovie(item.movie_id, e.currentTarget)}
          >
            {item.title}
          </button>
          {item.year && <span className="muted">({item.year})</span>}
          {item.is_watched ? (
            <span className="badge badge-accent">
              Watched · {item.current_rating} ★
            </span>
          ) : (
            <span className="badge">Unwatched</span>
          )}
          <span className="muted compact-date">{item.recommended_at.slice(0, 10)}</span>
          {runtimeLabel && <span className="muted">{runtimeLabel}</span>}
        </div>

        {editing ? (
          <div className="compact-inline-edit">
            <label className="compact-field-label">
              <span>Date</span>
              <input
                type="date"
                className="input"
                aria-label={`Edit recommended date for ${item.title}`}
                value={recDate}
                max={todayDateInput()}
                disabled={saving}
                onChange={(e) => setRecDate(e.target.value)}
              />
            </label>
            <label className="compact-field-label">
              <span>Recommended by</span>
              <input
                type="text"
                className="input"
                aria-label={`Edit recommenders for ${item.title}`}
                placeholder="Maya, Sam"
                value={recByText}
                disabled={saving}
                onChange={(e) => setRecByText(e.target.value)}
              />
            </label>
            <label className="compact-field-label">
              <span>Tags</span>
              <input
                type="text"
                className="input"
                aria-label={`Edit tags for ${item.title}`}
                placeholder="festival, sci-fi"
                value={tagsText}
                disabled={saving}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </label>
            <label className="compact-field-label" style={{ gridColumn: "1 / -1" }}>
              <span>Notes</span>
              <input
                type="text"
                className="input"
                aria-label={`Edit notes for ${item.title}`}
                value={notes}
                disabled={saving}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
            {rowError && (
              <div className="error-banner" role="alert">
                {rowError}
              </div>
            )}
            <div className="header-actions">
              <button
                type="button"
                className="btn btn-chip btn-primary"
                disabled={saving}
                onClick={() => void saveQuickEdit()}
              >
                {saving ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                className="btn btn-chip"
                disabled={saving}
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="compact-meta-line">
            {(item.recommended_by?.length ?? 0) > 0 && (
              <span className="muted">
                👤 {(item.recommended_by ?? []).join(", ")}
              </span>
            )}
            <WatchPillsRow
              showFormat={false}
              tags={item.tags}
              inlineMargin={(item.recommended_by?.length ?? 0) > 0}
            />
            {item.notes && <span className="muted">· {item.notes}</span>}
          </div>
        )}
      </div>

      <div className="compact-actions">
        {!item.is_watched && (
          <button
            type="button"
            className="btn btn-chip btn-primary"
            onClick={(e) => onLogWatch(item, e.currentTarget)}
          >
            + Log Watch
          </button>
        )}
        <button
          type="button"
          className="btn btn-chip"
          onClick={() => (editing ? setEditing(false) : startEdit())}
        >
          {editing ? "Close" : "Edit"}
        </button>
      </div>
    </div>
  );
}
