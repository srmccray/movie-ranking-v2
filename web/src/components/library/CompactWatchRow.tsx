import { useEffect, useState } from "react";
import { api, type EditWatchPayload, type WatchTile } from "../../api/client";
import { todayDateInput, WATCH_FORMATS } from "../../constants";
import { useAutoSaveDate } from "../../hooks/useAutoSaveDate";
import { AnimatedAccordion } from "../common/AnimatedAccordion";
import { ConfirmDeleteControl } from "../common/ConfirmDeleteControl";
import { LoadingSpinner } from "../common/LoadingSpinner";
import { PosterArtwork } from "../common/PosterArtwork";
import { StarRating } from "../common/StarRating";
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
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [draft, setDraft] = useState<WatchEnrichmentDraft>(() => makeEnrichmentDraft(tile));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const maxDate = todayDateInput();
  const committedDate = tile.watched_at.slice(0, 10);

  useEffect(() => {
    if (!detailsOpen) {
      setDraft(makeEnrichmentDraft(tile));
    }
  }, [tile, detailsOpen]);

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

  const { dateVal, handleDateChange, handleDateKeyDown, commitDateOrRevert } = useAutoSaveDate({
    committedDate,
    maxDate,
    forceCommit: tile.has_exact_date === false,
    onCommit: (nextDate) => {
      void patch({
        watched_at: `${nextDate}T12:00:00Z`,
        ...(tile.has_exact_date === false ? { has_exact_date: true } : {}),
      });
    },
  });

  async function handleSaveDetails() {
    await patch(draftToWatchPayload(draft));
    setDetailsOpen(false);
  }

  const hasDetails =
    Boolean(tile.notes?.trim()) ||
    Boolean(tile.would_not_rewatch) ||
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
              onKeyDown={handleDateKeyDown}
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
          <div className="header-actions mt-2">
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
