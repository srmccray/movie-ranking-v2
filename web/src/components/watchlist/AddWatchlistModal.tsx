import { useRef, useState } from "react";
import { api } from "../../api/client";
import { todayDateInput } from "../../constants";
import type { ReturnFocusTarget } from "../../hooks/useDialogLifecycle";
import { useLibraryVocabulary } from "../../hooks/useLibraryVocabulary";
import { DrawerShell } from "../common/DrawerShell";
import { LoadingSpinner } from "../common/LoadingSpinner";
import { PosterArtwork } from "../common/PosterArtwork";
import { TokenPillInput } from "../common/TokenPillInput";
import { parseTagsInput, parseWatchedWithInput } from "../library/WatchEnrichmentFields";

export type SelectedWatchlistMovie = {
  tmdb_id: number;
  title: string;
  year: number | null;
  poster_url: string | null;
  alreadyOnWatchlist: boolean;
  initialRecommendedAt: string;
  initialRecommendedByText: string;
  initialTagsText: string;
  initialNotes: string;
};

type Props = {
  open: boolean;
  movie: SelectedWatchlistMovie | null;
  returnFocusTo?: ReturnFocusTarget;
  onSaved: () => Promise<void>;
  onClose: () => void;
};

export function AddWatchlistModal({
  open,
  movie,
  returnFocusTo,
  onSaved,
  onClose,
}: Props) {
  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const lastMovieRef = useRef<SelectedWatchlistMovie | null>(null);
  if (movie) {
    lastMovieRef.current = movie;
  }

  const isOpen = open && Boolean(movie);
  const activeMovie = isOpen ? movie : (movie ?? lastMovieRef.current);

  const [recommendedDate, setRecommendedDate] = useState(todayDateInput());
  const [recommendedByText, setRecommendedByText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const vocab = useLibraryVocabulary(isOpen);

  const syncKey =
    isOpen && movie
      ? `${movie.tmdb_id}|${movie.initialRecommendedAt}|${movie.initialRecommendedByText}|${movie.initialTagsText}|${movie.initialNotes}`
      : "";
  const [prevSyncKey, setPrevSyncKey] = useState("");
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (isOpen && movie) {
      setRecommendedDate(movie.initialRecommendedAt || todayDateInput());
      setRecommendedByText(movie.initialRecommendedByText);
      setTagsText(movie.initialTagsText);
      setNotes(movie.initialNotes);
      setError(null);
    } else {
      setRecommendedByText("");
      setTagsText("");
      setNotes("");
      setError(null);
    }
  }

  if (!activeMovie) return null;

  const peopleSuggestions = vocab.recommended_by?.length
    ? vocab.recommended_by
    : vocab.watched_with;
  const tagSuggestions = vocab.watchlist_tags?.length ? vocab.watchlist_tags : vocab.tags;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMovie || saving) return;
    setSaving(true);
    setError(null);
    try {
      await api.addToWatchlist({
        tmdb_id: activeMovie.tmdb_id,
        recommended_at: `${recommendedDate}T12:00:00Z`,
        recommended_by: parseWatchedWithInput(recommendedByText),
        tags: parseTagsInput(tagsText),
        notes: notes.trim() || null,
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save to watchlist.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DrawerShell
      open={isOpen}
      title={activeMovie.title}
      closeLabel="Close add to watchlist dialog"
      closeButtonContent="✕"
      closeButtonClassName="btn log-watch-close"
      backdropClassName="drawer-backdrop-form"
      panelClassName="log-watch-drawer-panel"
      initialFocusRef={dateInputRef}
      returnFocusTo={returnFocusTo}
      closeDisabled={saving}
      onClose={onClose}
      headerContent={(titleId) => (
        <div className="log-watch-header">
          <div className="log-watch-movie">
            <PosterArtwork posterUrl={activeMovie.poster_url} title={activeMovie.title} size="md" />
            <div className="inline-selected-info">
              <h2 id={titleId} className="log-watch-title">
                {activeMovie.title}
                {activeMovie.year ? <span className="muted"> ({activeMovie.year})</span> : null}
              </h2>
              {activeMovie.alreadyOnWatchlist && (
                <span className="badge companion-pill">
                  Already on Watchlist · Merge recommender
                </span>
              )}
              <button type="button" className="btn-link" disabled={saving} onClick={onClose}>
                Choose different movie
              </button>
            </div>
          </div>
        </div>
      )}
    >
      <form
        key={syncKey || "closed"}
        onSubmit={(e) => void handleSubmit(e)}
        className="inline-selected-form log-watch-form"
      >
        <div className="log-watch-body">
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}

          <label className="field-row">
            <span className="muted">Recommended Date</span>
            <input
              ref={dateInputRef}
              type="date"
              className="input"
              value={recommendedDate}
              max={todayDateInput()}
              disabled={saving}
              onChange={(e) => setRecommendedDate(e.target.value)}
              required
            />
          </label>

          <TokenPillInput
            label="Recommended by (comma-separated)"
            inputAriaLabel="Recommended by"
            placeholder="Alice, Bob"
            valueText={recommendedByText}
            disabled={saving}
            suggestions={peopleSuggestions}
            parseTokens={parseWatchedWithInput}
            tokenPrefix="👤 "
            selectedListAriaLabel="Selected recommenders"
            removeLabelPrefix="Remove recommender"
            quickLabel="Quick-add recommenders"
            onChange={setRecommendedByText}
          />

          <TokenPillInput
            label="Tags (comma-separated)"
            inputAriaLabel="Watchlist tags"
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
              aria-label="Recommendation notes"
              rows={3}
              maxLength={1000}
              placeholder="Why it was recommended, streaming service, etc..."
              value={notes}
              disabled={saving}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
        </div>

        <div className="log-watch-footer">
          <button type="button" className="btn" disabled={saving} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <LoadingSpinner size="sm" label="Saving..." inline /> : "Save to Watchlist"}
          </button>
        </div>
      </form>
    </DrawerShell>
  );
}
