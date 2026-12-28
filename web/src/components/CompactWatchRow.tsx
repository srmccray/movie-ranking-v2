import { useEffect, useRef, useState } from "react";
import { api, type EditWatchPayload, type WatchTile } from "../api/client";
import { todayDateInput, WATCH_FORMATS } from "../constants";
import { AnimatedAccordion } from "./AnimatedAccordion";
import { ConfirmDeleteControl } from "./ConfirmDeleteControl";
import { LoadingSpinner } from "./LoadingSpinner";
import { PosterArtwork } from "./PosterArtwork";
import { StarRating } from "./StarRating";
import {
  WatchEnrichmentFields,
  draftToWatchPayload,
  makeEnrichmentDraft,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";
import { WatchFormatIcon } from "./WatchFormatIcon";
import { WatchPillsRow } from "./WatchPillsRow";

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
  const [draft, setDraft] = useState<WatchEnrichmentDraft>(() => makeEnrichmentDraft(tile));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dateTimerRef = useRef<number | null>(null);
  const isTypingDateRef = useRef(false);
  const maxDate = todayDateInput();
  const committedDate = tile.watched_at.slice(0, 10);

  useEffect(() => {
    setDateVal(committedDate);
    if (!detailsOpen) {
      setDraft(makeEnrichmentDraft(tile));
    }
  }, [tile, committedDate, detailsOpen]);

  useEffect(
    () => () => {
      if (dateTimerRef.current !== null) window.clearTimeout(dateTimerRef.current);
    },
    [],
  );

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

  function isPlausibleDate(val: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
    const year = Number(val.slice(0, 4));
    return year >= 1888 && val <= maxDate;
  }

  function handleDateChange(nextDate: string) {
    setDateVal(nextDate);
    if (dateTimerRef.current !== null) {
      window.clearTimeout(dateTimerRef.current);
      dateTimerRef.current = null;
    }
    if (!isTypingDateRef.current && isPlausibleDate(nextDate) && nextDate !== committedDate) {
      dateTimerRef.current = window.setTimeout(() => {
        dateTimerRef.current = null;
        void patch({ watched_at: `${nextDate}T12:00:00Z` });
      }, 120);
    }
  }

  function commitDateOrRevert() {
    isTypingDateRef.current = false;
    if (dateTimerRef.current !== null) {
      window.clearTimeout(dateTimerRef.current);
      dateTimerRef.current = null;
    }
    if (isPlausibleDate(dateVal)) {
      if (dateVal !== committedDate || tile.has_exact_date === false) {
        void patch({
          watched_at: `${dateVal}T12:00:00Z`,
          ...(tile.has_exact_date === false ? { has_exact_date: true } : {}),
        });
      }
    } else {
      setDateVal(committedDate);
    }
  }

  async function handleSaveDetails() {
    await patch(draftToWatchPayload(draft));
    setDetailsOpen(false);
  }

  const hasDetails =
    Boolean(tile.notes?.trim()) ||
    Boolean(tile.would_not_rewatch) ||
    Boolean(tile.watch_platform?.trim()) ||
    (tile.standout_aspects?.length ?? 0) > 0 ||
    (tile.watched_with?.length ?? 0) > 0 ||
    (tile.tags?.length ?? 0) > 0;
  const hasPills = hasDetails;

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
          {busy && <LoadingSpinner size="sm" label="Saving..." inline hideLabel />}
        </div>

        <div className="compact-row-controls">
          <StarRating
            value={tile.rating}
            disabled={busy}
            label={`Rating for ${tile.title}`}
            onChange={(rating) => {
              if (!busy) void patch({ rating });
            }}
          />
          <button
            type="button"
            className={`btn btn-chip compact-fmt-btn ${tile.is_favorite ? "btn-active" : ""}`}
            aria-label={tile.is_favorite ? `Unfavorite ${tile.title}` : `Favorite ${tile.title}`}
            aria-pressed={tile.is_favorite}
            disabled={busy}
            onClick={() => void patch({ is_favorite: !tile.is_favorite })}
          >
            {tile.is_favorite ? "♥" : "♡"}
          </button>
          {tile.has_exact_date === false ? (
            <button
              type="button"
              className="btn btn-chip compact-fmt-btn"
              aria-label={`Set exact watch date for ${tile.title}`}
              disabled={busy}
              onClick={() => void patch({ has_exact_date: true })}
            >
              Seen previously
            </button>
          ) : (
            <input
              type="date"
              className="input compact-date-input"
              aria-label={`Watch date for ${tile.title}`}
              value={dateVal}
              max={maxDate}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitDateOrRevert();
                } else if (/^[0-9]$/.test(e.key) || e.key === "Backspace" || e.key === "Delete") {
                  isTypingDateRef.current = true;
                }
              }}
              onChange={(e) => handleDateChange(e.target.value)}
              onBlur={commitDateOrRevert}
            />
          )}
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
            {detailsOpen ? "Close" : hasDetails ? "✎ Details" : "+ Details"}
          </button>
          <ConfirmDeleteControl
            disabled={busy}
            confirmGroupClassName="compact-delete-confirm"
            onConfirmDelete={async () => {
              setBusy(true);
              setError(null);
              try {
                await api.deleteWatch(tile.watch_id);
                await onRefresh();
              } finally {
                setBusy(false);
              }
            }}
            onError={setError}
          />
        </div>
      </div>

      {hasPills && (
        <div className="compact-row-pills">
          <WatchPillsRow
            showFormat={false}
            watchPlatform={tile.watch_platform}
            standoutAspects={tile.standout_aspects}
            wouldNotRewatch={tile.would_not_rewatch}
            watchedWith={tile.watched_with}
            tags={tile.tags}
            companionsFirst
          />
          {tile.notes && <p className="watch-note-preview">{tile.notes}</p>}
        </div>
      )}

      <AnimatedAccordion open={detailsOpen}>
        <div className="compact-row-editor">
          <WatchEnrichmentFields draft={draft} disabled={busy} onChange={setDraft} />
          <div className="header-actions" style={{ marginTop: 8 }}>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void handleSaveDetails()}>
              Save Details
            </button>
            <button type="button" className="btn" disabled={busy} onClick={() => { setDraft(makeEnrichmentDraft(tile)); setDetailsOpen(false); }}>
              Cancel
            </button>
          </div>
        </div>
      </AnimatedAccordion>

      {error && (
        <div className="error-banner" role="status">
          {error}
        </div>
      )}
    </article>
  );
}
