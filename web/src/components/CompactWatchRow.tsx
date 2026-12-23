import { useEffect, useState } from "react";
import { api, type EditWatchPayload, type WatchTile } from "../api/client";
import { WATCH_FORMATS } from "../constants";
import { PosterArtwork } from "./PosterArtwork";
import { StarRating } from "./StarRating";
import {
  WatchEnrichmentFields,
  parseTagsInput,
  parseWatchedWithInput,
  sortPillsAlphabetically,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";
import { WatchFormatIcon } from "./WatchFormatIcon";

type Props = {
  tile: WatchTile;
  selected?: boolean;
  onToggleSelect?: (watchId: string, shiftKey: boolean) => void;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
  onPatchWatch?: (
    watchId: string,
    entryId: string,
    payload: EditWatchPayload,
  ) => Promise<void>;
  onRefresh: () => Promise<void>;
};

function makeDraft(tile: WatchTile): WatchEnrichmentDraft {
  return {
    notes: tile.notes ?? "",
    wouldNotRewatch: Boolean(tile.would_not_rewatch),
    watchFormat: tile.watch_format ?? "",
    isFavorite: Boolean(tile.is_favorite),
    tagsText: sortPillsAlphabetically(tile.tags).join(", "),
    watchedWithText: sortPillsAlphabetically(tile.watched_with).join(", "),
  };
}

export function CompactWatchRow({
  tile,
  selected = false,
  onToggleSelect,
  onInspectMovie,
  onPatchWatch,
  onRefresh,
}: Props) {
  const [dateVal, setDateVal] = useState(tile.watched_at.slice(0, 10));
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [draft, setDraft] = useState<WatchEnrichmentDraft>(() => makeDraft(tile));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDateVal(tile.watched_at.slice(0, 10));
    setDraft(makeDraft(tile));
  }, [tile]);

  useEffect(() => {
    if (!confirmDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmDelete(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDelete]);

  async function patch(payload: EditWatchPayload) {
    setBusy(true);
    setError(null);
    try {
      if (onPatchWatch) {
        await onPatchWatch(tile.watch_id, tile.entry_id, payload);
      } else {
        await api.editWatch(tile.watch_id, payload);
        await onRefresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update watch");
    } finally {
      setBusy(false);
    }
  }

  async function handleDateChange(nextDate: string) {
    setDateVal(nextDate);
    if (/^\d{4}-\d{2}-\d{2}$/.test(nextDate) && nextDate !== tile.watched_at.slice(0, 10)) {
      await patch({ watched_at: `${nextDate}T12:00:00Z` });
    }
  }

  async function handleSaveDetails() {
    await patch({
      notes: draft.notes.trim() || null,
      would_not_rewatch: draft.wouldNotRewatch,
      watch_format: draft.watchFormat || null,
      is_favorite: draft.isFavorite,
      tags: parseTagsInput(draft.tagsText),
      watched_with: parseWatchedWithInput(draft.watchedWithText),
    });
    setDetailsOpen(false);
  }

  async function handleDelete() {
    setBusy(true);
    setError(null);
    try {
      await api.deleteWatch(tile.watch_id);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete watch");
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  const sortedTags = sortPillsAlphabetically(tile.tags);
  const sortedCrew = sortPillsAlphabetically(tile.watched_with);

  return (
    <article className="compact-watch-row card" aria-label={`Compact row for ${tile.title}`}>
      <div className="compact-row-main">
        <div className="compact-row-film">
          {onToggleSelect && (
            <input
              type="checkbox"
              className="compact-select-checkbox"
              aria-label={`Select ${tile.title}`}
              checked={selected}
              onClick={(e) => onToggleSelect(tile.watch_id, e.shiftKey)}
              onChange={() => {}}
            />
          )}
          <div className="compact-row-poster">
            <PosterArtwork posterUrl={tile.poster_url} title={tile.title} size="sm" />
          </div>
          <div className="compact-row-title-wrap">
            <button
              type="button"
              className="btn-link compact-row-title"
              onClick={(e) => onInspectMovie(tile.movie_id, e.currentTarget)}
            >
              {tile.title}
            </button>
            <span className="muted compact-row-meta">
              {tile.year ?? ""}
              {tile.watch_number > 1 ? ` · Rewatch #${tile.watch_number}` : ""}
            </span>
          </div>
        </div>

        <div className="compact-row-controls">
          <StarRating
            value={tile.rating}
            label={`Rating for ${tile.title}`}
            onChange={(rating) => {
              if (!busy) void patch({ rating });
            }}
          />
          <button
            type="button"
            className={`btn btn-icon ${tile.is_favorite ? "btn-active" : ""}`}
            aria-label={tile.is_favorite ? `Unfavorite ${tile.title}` : `Favorite ${tile.title}`}
            aria-pressed={tile.is_favorite}
            disabled={busy}
            onClick={() => void patch({ is_favorite: !tile.is_favorite })}
          >
            {tile.is_favorite ? "♥" : "♡"}
          </button>
          <input
            type="date"
            className="input compact-date-input"
            aria-label={`Watch date for ${tile.title}`}
            value={dateVal}
            disabled={busy}
            onChange={(e) => void handleDateChange(e.target.value)}
          />
          <div className="compact-format-group" role="group" aria-label={`Format for ${tile.title}`}>
            {WATCH_FORMATS.map((fmt) => {
              const active = tile.watch_format === fmt.value;
              return (
                <button
                  key={fmt.value}
                  type="button"
                  className={`btn btn-chip compact-fmt-btn ${active ? "btn-active" : ""}`}
                  aria-label={`${fmt.label} format for ${tile.title}`}
                  aria-pressed={active}
                  title={fmt.label}
                  disabled={busy}
                  onClick={() => void patch({ watch_format: active ? null : fmt.value })}
                >
                  <WatchFormatIcon format={fmt.value} />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn-chip"
            aria-expanded={detailsOpen}
            aria-label={detailsOpen ? `Close details for ${tile.title}` : `Edit details for ${tile.title}`}
            onClick={() => setDetailsOpen((prev) => !prev)}
          >
            {detailsOpen ? "Close" : sortedTags.length + sortedCrew.length > 0 ? "✎ Details" : "+ Details"}
          </button>
          {confirmDelete ? (
            <span className="compact-delete-confirm">
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy}
                onClick={() => void handleDelete()}
              >
                Confirm Delete
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="btn btn-danger-outline"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {(sortedCrew.length > 0 || sortedTags.length > 0) && (
        <div className="compact-row-pills">
          {sortedCrew.map((person) => (
            <span key={person} className="badge">
              👤 {person}
            </span>
          ))}
          {sortedTags.map((tag) => (
            <span key={tag} className="badge tag-pill">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {detailsOpen && (
        <div className="compact-row-editor">
          <WatchEnrichmentFields draft={draft} disabled={busy} onChange={setDraft} />
          <div className="header-actions" style={{ marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => void handleSaveDetails()}
            >
              Save Details
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => {
                setDraft(makeDraft(tile));
                setDetailsOpen(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="error-banner" role="status">
          {error}
        </div>
      )}
    </article>
  );
}
