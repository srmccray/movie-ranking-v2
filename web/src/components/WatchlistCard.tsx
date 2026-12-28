import { useEffect, useState } from "react";
import { api, type EditWatchlistPayload, type WatchlistItem } from "../api/client";
import { formatRuntime, todayDateInput } from "../constants";
import { useLibraryVocabulary } from "../hooks/useLibraryVocabulary";
import { AnimatedAccordion } from "./AnimatedAccordion";
import { ConfirmDeleteControl } from "./ConfirmDeleteControl";
import { LoadingSpinner } from "./LoadingSpinner";
import { PosterArtwork } from "./PosterArtwork";
import { TokenPillInput } from "./TokenPillInput";
import {
  parseTagsInput,
  parseWatchedWithInput,
  sortPillsAlphabetically,
} from "./WatchEnrichmentFields";
import { WatchPillsRow } from "./WatchPillsRow";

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
  const vocab = useLibraryVocabulary(detailsOpen);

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
  const peopleSuggestions = vocab.recommended_by?.length
    ? vocab.recommended_by
    : vocab.watched_with;
  const tagSuggestions = vocab.watchlist_tags?.length ? vocab.watchlist_tags : vocab.tags;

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
              Watched{item.current_rating ? ` · ${item.current_rating} ★` : ""}
              {item.first_watched_at ? ` (${item.first_watched_at.slice(0, 10)})` : ""}
            </span>
          )}
          <button
            type="button"
            className="btn btn-chip"
            aria-expanded={detailsOpen}
            disabled={saving}
            onClick={() => setDetailsOpen((prev) => !prev)}
          >
            {detailsOpen ? "Close" : hasDetails ? "✎ Edit details" : "+ Add details"}
          </button>
          {saving && <LoadingSpinner size="sm" label="Saving..." inline />}
        </div>

        {hasDetails && (
          <div className="card-enrichment-block">
            <div className="header-actions">
              <WatchPillsRow
                showFormat={false}
                watchedWith={item.recommended_by}
                tags={item.tags}
                companionsFirst
              />
            </div>
            {item.notes && <p className="watch-note-preview">{item.notes}</p>}
          </div>
        )}

        <AnimatedAccordion open={detailsOpen}>
          <div className="card-enrichment-editor">
            <TokenPillInput
              label="Recommended by (comma-separated)"
              inputAriaLabel={`Recommended by for ${item.title}`}
              placeholder="Alice, Bob"
              valueText={recByText}
              disabled={saving}
              suggestions={peopleSuggestions}
              parseTokens={parseWatchedWithInput}
              tokenPrefix="👤 "
              selectedListAriaLabel="Selected recommenders"
              removeLabelPrefix="Remove recommender"
              quickLabel="Quick-add recommenders"
              onChange={setRecByText}
            />
            <TokenPillInput
              label="Tags (comma-separated)"
              inputAriaLabel={`Tags for ${item.title}`}
              placeholder="date-night, sci-fi"
              valueText={tagsText}
              disabled={saving}
              suggestions={tagSuggestions}
              parseTokens={parseTagsInput}
              tokenPrefix="#"
              selectedListAriaLabel="Selected tags"
              removeLabelPrefix="Remove tag"
              quickLabel="Quick-add tags"
              onChange={setTagsText}
            />
            <label className="field-row" style={{ marginBottom: 0 }}>
              <span className="muted">Recommendation notes</span>
              <textarea
                className="input"
                aria-label={`Recommendation notes for ${item.title}`}
                rows={2}
                maxLength={1000}
                value={notes}
                disabled={saving}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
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
                onClick={() => setDetailsOpen(false)}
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

          <div style={{ marginLeft: "auto" }} className="header-actions">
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
