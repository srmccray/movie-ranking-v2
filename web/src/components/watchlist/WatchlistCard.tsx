import { useEffect, useState } from "react";
import { api, type EditWatchlistPayload, type WatchlistItem } from "../../api/client";
import { formatRating, formatRuntime, todayDateInput } from "../../constants";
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
  onUpdated: () => Promise<void>;
  onLogWatch: (item: WatchlistItem, triggerEl: HTMLElement) => void;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
};

export function WatchlistCard({ item, onUpdated, onLogWatch, onInspectMovie }: Props) {
  const isoDate = item.recommended_at.slice(0, 10);
  const [editingDate, setEditingDate] = useState(false);
  const [draftDate, setDraftDate] = useState(isoDate);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [recByText, setRecByText] = useState(() =>
    sortPillsAlphabetically(item.recommended_by).join(", "),
  );
  const [tagsText, setTagsText] = useState(() => sortPillsAlphabetically(item.tags).join(", "));
  const [notes, setNotes] = useState(item.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraftDate(isoDate);
    if (!detailsOpen) {
      setRecByText(sortPillsAlphabetically(item.recommended_by).join(", "));
      setTagsText(sortPillsAlphabetically(item.tags).join(", "));
      setNotes(item.notes ?? "");
    }
  }, [item, isoDate, detailsOpen]);

  const runtimeLabel = formatRuntime(item.runtime_minutes);
  const metaParts = [
    item.year ? String(item.year) : null,
    item.genre_names.slice(0, 2).join(" / ") || null,
    runtimeLabel,
  ].filter(Boolean);

  async function applyPatch(payload: EditWatchlistPayload, fallbackMsg: string) {
    setSaving(true);
    setError(null);
    try {
      await api.editWatchlistItem(item.id, payload);
      await onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallbackMsg);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDate() {
    if (!draftDate) return;
    await applyPatch({ recommended_at: `${draftDate}T12:00:00Z` }, "Failed to update date");
    setEditingDate(false);
  }

  async function handleSaveDetails() {
    await applyPatch(
      {
        recommended_by: parseWatchedWithInput(recByText),
        tags: parseTagsInput(tagsText),
        notes: notes.trim() || null,
      },
      "Failed to update recommendation details",
    );
    setDetailsOpen(false);
  }

  const hasDetails =
    (item.recommended_by?.length ?? 0) > 0 ||
    (item.tags?.length ?? 0) > 0 ||
    Boolean(item.notes?.trim());

  function resetDraftFromItem() {
    setRecByText(sortPillsAlphabetically(item.recommended_by).join(", "));
    setTagsText(sortPillsAlphabetically(item.tags).join(", "));
    setNotes(item.notes ?? "");
  }

  return (
    <article className="card movie-card-visual">
      <button
        type="button"
        className="card-inspect-btn"
        aria-label={`Inspect details for ${item.title}`}
        onClick={(e) => onInspectMovie(item.movie_id, e.currentTarget)}
      >
        <PosterArtwork posterUrl={item.poster_url} title={item.title} size="md" />
      </button>

      <div className="movie-card-body">
        <div className="movie-card-top">
          <div className="header-actions">
            <h3 className="card-title">
              <button
                type="button"
                className="card-inspect-btn"
                onClick={(e) => onInspectMovie(item.movie_id, e.currentTarget)}
              >
                {item.title}
              </button>
            </h3>
            {item.vote_average !== null && item.vote_average !== undefined && (
              <span className="badge">TMDB {item.vote_average.toFixed(1)}</span>
            )}
          </div>
          {metaParts.length > 0 && <div className="muted">{metaParts.join(" · ")}</div>}
          {item.director && <div className="muted">Dir. {item.director}</div>}
        </div>

        <div className="header-actions">
          {!item.is_watched ? (
            <button
              type="button"
              className="btn btn-chip btn-primary"
              disabled={saving}
              onClick={(e) => onLogWatch(item, e.currentTarget)}
            >
              + Log Watch
            </button>
          ) : (
            <span className="badge rating-pill">
              Watched{item.current_rating ? ` · ${formatRating(item.current_rating)} ★` : ""}
              {item.first_watched_at ? ` (${item.first_watched_at.slice(0, 10)})` : ""}
            </span>
          )}
          {saving && <LoadingSpinner size="sm" label="Saving..." inline />}
        </div>

        <div className="card-enrichment-block">
          <div className="header-actions">
            <WatchPillsRow
              showFormat={false}
              watchedWith={item.recommended_by}
              tags={item.tags}
              companionsFirst
            />
            <button
              type="button"
              className="btn-link"
              aria-expanded={detailsOpen}
              disabled={saving}
              onClick={() => {
                if (!detailsOpen) resetDraftFromItem();
                setDetailsOpen((prev) => !prev);
              }}
            >
              {detailsOpen ? "Close details" : hasDetails ? "Edit details" : "+ Details"}
            </button>
          </div>
          {item.notes && !detailsOpen && <p className="watch-note-preview">{item.notes}</p>}

          <AnimatedAccordion open={detailsOpen}>
            <div className="card-enrichment-editor">
              <WatchlistEnrichmentFields
                title={item.title}
                enabled={detailsOpen}
                disabled={saving}
                recByText={recByText}
                tagsText={tagsText}
                notes={notes}
                onRecByChange={setRecByText}
                onTagsChange={setTagsText}
                onNotesChange={setNotes}
              />
              <div className="header-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={saving}
                  onClick={() => void handleSaveDetails()}
                >
                  Save Details
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={saving}
                  onClick={() => {
                    resetDraftFromItem();
                    setDetailsOpen(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </AnimatedAccordion>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="header-actions movie-card-actions">
          {!editingDate ? (
            <button
              type="button"
              className="btn-link"
              aria-label={`Edit recommended date for ${item.title}, currently ${isoDate}`}
              disabled={saving}
              onClick={() => {
                setDraftDate(isoDate);
                setEditingDate(true);
              }}
            >
              Recommended {isoDate}
            </button>
          ) : (
            <div className="header-actions">
              <input
                type="date"
                className="input"
                aria-label={`Recommended date for ${item.title}`}
                value={draftDate}
                max={todayDateInput()}
                onChange={(e) => setDraftDate(e.target.value)}
                disabled={saving}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={() => void handleSaveDate()}
              >
                Save Date
              </button>
              <button
                type="button"
                className="btn"
                disabled={saving}
                onClick={() => setEditingDate(false)}
              >
                Cancel
              </button>
            </div>
          )}

          <div className="header-actions push-end">
            <ConfirmDeleteControl
              disabled={saving}
              onConfirmDelete={async () => {
                setSaving(true);
                setError(null);
                try {
                  await api.deleteWatchlistItem(item.id);
                  await onUpdated();
                } finally {
                  setSaving(false);
                }
              }}
              onError={setError}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
