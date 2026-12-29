import { useEffect, useState } from "react";
import { api, type EditWatchlistPayload, type WatchlistItem } from "../../api/client";
import { formatRating, formatRuntime, todayDateInput } from "../../constants";
import { useAutoSaveDate } from "../../hooks/useAutoSaveDate";
import { AnimatedAccordion } from "../common/AnimatedAccordion";
import { ConfirmDeleteControl } from "../common/ConfirmDeleteControl";
import { LoadingSpinner } from "../common/LoadingSpinner";
import { PosterArtwork } from "../common/PosterArtwork";
import {
  parseTagsInput,
  parseWatchedWithInput,
  sortPillsAlphabetically,
} from "../library/WatchEnrichmentFields";
import { WatchPillsRow } from "../library/WatchPillsRow";
import { WatchlistEnrichmentFields } from "./WatchlistEnrichmentFields";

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
  const committedDate = item.recommended_at.slice(0, 10);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [recByText, setRecByText] = useState(() =>
    sortPillsAlphabetically(item.recommended_by).join(", "),
  );
  const [tagsText, setTagsText] = useState(() => sortPillsAlphabetically(item.tags).join(", "));
  const [notes, setNotes] = useState(item.notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const maxDate = todayDateInput();
  const runtimeLabel = formatRuntime(item.runtime_minutes);

  useEffect(() => {
    if (!detailsOpen) {
      setRecByText(sortPillsAlphabetically(item.recommended_by).join(", "));
      setTagsText(sortPillsAlphabetically(item.tags).join(", "));
      setNotes(item.notes ?? "");
    }
  }, [item, detailsOpen]);

  function resetDraft() {
    setRecByText(sortPillsAlphabetically(item.recommended_by).join(", "));
    setTagsText(sortPillsAlphabetically(item.tags).join(", "));
    setNotes(item.notes ?? "");
  }

  async function patchItem(payload: EditWatchlistPayload) {
    setBusy(true);
    setError(null);
    try {
      await api.editWatchlistItem(item.id, payload);
      await onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save recommendation");
    } finally {
      setBusy(false);
    }
  }

  const { dateVal, handleDateChange, handleDateKeyDown, commitDateOrRevert } = useAutoSaveDate({
    committedDate,
    maxDate,
    onCommit: (nextDate) => {
      void patchItem({ recommended_at: `${nextDate}T12:00:00Z` });
    },
  });

  async function handleSaveDetails() {
    await patchItem({
      recommended_by: parseWatchedWithInput(recByText),
      tags: parseTagsInput(tagsText),
      notes: notes.trim() || null,
    });
    setDetailsOpen(false);
  }

  const hasDetails =
    (item.recommended_by?.length ?? 0) > 0 ||
    (item.tags?.length ?? 0) > 0 ||
    Boolean(item.notes?.trim());
  const subMeta = [item.year ? String(item.year) : null, runtimeLabel].filter(Boolean).join(" · ");

  return (
    <article
      className="compact-watch-row card"
      role="listitem"
      aria-label={`Compact row for ${item.title}`}
    >
      <div className="compact-row-main">
        <div className="compact-row-film">
          <input
            type="checkbox"
            className="compact-select-checkbox"
            checked={selected}
            aria-label={`Select ${item.title}`}
            onClick={(e) => onToggleSelect(item.id, e.shiftKey)}
            onChange={() => {}}
          />
          <div className="compact-row-poster">
            <PosterArtwork posterUrl={item.poster_url} title={item.title} size="sm" />
          </div>
          <div className="compact-row-title-wrap">
            <button
              type="button"
              className="btn-link compact-row-title"
              onClick={(e) => onInspectMovie(item.movie_id, e.currentTarget)}
            >
              {item.title}
            </button>
            {subMeta && <span className="muted compact-row-meta">{subMeta}</span>}
          </div>
          {busy && <LoadingSpinner size="sm" label="Saving..." inline hideLabel />}
        </div>

        <div className="compact-row-controls">
          {!item.is_watched ? (
            <button
              type="button"
              className="btn btn-chip btn-primary"
              disabled={busy}
              onClick={(e) => onLogWatch(item, e.currentTarget)}
            >
              + Log Watch
            </button>
          ) : (
            <span className="badge rating-pill">
              Watched{item.current_rating ? ` · ${formatRating(item.current_rating)} ★` : ""}
            </span>
          )}

          <input
            type="date"
            className="input compact-date-input"
            aria-label={`Recommended date for ${item.title}`}
            value={dateVal}
            max={maxDate}
            disabled={busy}
            onKeyDown={handleDateKeyDown}
            onChange={(e) => handleDateChange(e.target.value)}
            onBlur={commitDateOrRevert}
          />

          <button
            type="button"
            className="btn btn-chip"
            aria-expanded={detailsOpen}
            aria-label={
              detailsOpen ? `Close details for ${item.title}` : `Edit details for ${item.title}`
            }
            disabled={busy}
            onClick={() => {
              if (!detailsOpen) resetDraft();
              setDetailsOpen((prev) => !prev);
            }}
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
                await api.deleteWatchlistItem(item.id);
                await onUpdated();
              } finally {
                setBusy(false);
              }
            }}
            onError={setError}
          />
        </div>
      </div>

      {hasDetails && !detailsOpen && (
        <div className="compact-row-pills">
          <WatchPillsRow
            showFormat={false}
            watchedWith={item.recommended_by}
            tags={item.tags}
            companionsFirst
          />
          {item.notes && <p className="watch-note-preview">{item.notes}</p>}
        </div>
      )}

      <AnimatedAccordion open={detailsOpen}>
        <div className="compact-row-editor">
          <WatchlistEnrichmentFields
            title={item.title}
            enabled={detailsOpen}
            disabled={busy}
            recByText={recByText}
            tagsText={tagsText}
            notes={notes}
            onRecByChange={setRecByText}
            onTagsChange={setTagsText}
            onNotesChange={setNotes}
          />
          <div className="header-actions mt-2">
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
                resetDraft();
                setDetailsOpen(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </AnimatedAccordion>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
    </article>
  );
}
