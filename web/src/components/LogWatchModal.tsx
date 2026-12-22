import { useEffect } from "react";
import { LoadingSpinner } from "./LoadingSpinner";
import { PosterArtwork } from "./PosterArtwork";
import { StarRating } from "./StarRating";
import { WatchEnrichmentFields, type WatchEnrichmentDraft } from "./WatchEnrichmentFields";

export type SelectedWatchMovie = {
  tmdb_id: number;
  title: string;
  year: number | null;
  poster_url: string | null;
  current_rating: number | null;
  watch_count: number;
};

type Props = {
  movie: SelectedWatchMovie;
  rating: number;
  watchDate: string;
  maxDate: string;
  showDetails: boolean;
  enrichment: WatchEnrichmentDraft;
  saving: boolean;
  error: string | null;
  onRatingChange: (rating: number) => void;
  onWatchDateChange: (date: string) => void;
  onToggleDetails: () => void;
  onEnrichmentChange: (next: WatchEnrichmentDraft) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
};

export function LogWatchModal({
  movie,
  rating,
  watchDate,
  maxDate,
  showDetails,
  enrichment,
  saving,
  error,
  onRatingChange,
  onWatchDateChange,
  onToggleDetails,
  onEnrichmentChange,
  onSubmit,
  onClose,
}: Props) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, saving]);

  return (
    <div
      className="log-watch-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        className="log-watch-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-watch-modal-title"
      >
        <div className="log-watch-header">
          <div className="log-watch-movie">
            <PosterArtwork posterUrl={movie.poster_url} title={movie.title} size="md" />
            <div className="inline-selected-info">
              <h2 id="log-watch-modal-title" className="log-watch-title">
                {movie.title}
                {movie.year ? <span className="muted"> ({movie.year})</span> : null}
              </h2>
              {movie.watch_count > 0 && (
                <span className="badge">
                  Previously watched {movie.watch_count}{" "}
                  {movie.watch_count === 1 ? "time" : "times"}
                </span>
              )}
              <button
                type="button"
                className="btn-link"
                disabled={saving}
                onClick={onClose}
              >
                Choose different movie
              </button>
            </div>
          </div>
          <button
            type="button"
            className="btn log-watch-close"
            aria-label="Close log watch dialog"
            disabled={saving}
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="inline-selected-form">
          <div className="log-watch-controls">
            <div className="field-row">
              <span className="muted">Your Rating</span>
              <StarRating value={rating} onChange={onRatingChange} size="lg" label="Your rating" />
            </div>

            <label className="field-row">
              <span className="muted">Watch Date</span>
              <input
                type="date"
                className="input"
                value={watchDate}
                max={maxDate}
                onChange={(e) => onWatchDateChange(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="log-watch-details-row">
            <button
              type="button"
              className="btn"
              aria-expanded={showDetails}
              disabled={saving}
              onClick={onToggleDetails}
            >
              {showDetails ? "− Hide details" : "+ Add details"}
            </button>
          </div>

          {showDetails && (
            <WatchEnrichmentFields
              draft={enrichment}
              disabled={saving}
              onChange={onEnrichmentChange}
            />
          )}

          <div className="log-watch-footer">
            <button type="button" className="btn" disabled={saving} onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || rating < 1}
            >
              {saving ? <LoadingSpinner size="sm" label="Saving..." inline /> : "Save Watch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
