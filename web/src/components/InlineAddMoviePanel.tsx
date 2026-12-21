import { useState } from "react";
import { api, type MovieSearchResult } from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieAutocomplete } from "./MovieAutocomplete";
import { PosterArtwork } from "./PosterArtwork";
import { StarRating } from "./StarRating";
import {
  WatchEnrichmentFields,
  parseTagsInput,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";

const EMPTY_ENRICHMENT: WatchEnrichmentDraft = {
  notes: "",
  wouldNotRewatch: false,
  watchFormat: "",
  isFavorite: false,
  tagsText: "",
};

type SelectedMovie = {
  tmdb_id: number;
  title: string;
  year: number | null;
  poster_url: string | null;
  current_rating: number | null;
  watch_count: number;
};

type Props = {
  onSaved: () => Promise<void>;
};

function todayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toSelected(movie: MovieSearchResult): SelectedMovie {
  return {
    tmdb_id: movie.tmdb_id,
    title: movie.title,
    year: movie.year ?? null,
    poster_url: movie.poster_url ?? null,
    current_rating: movie.current_rating ?? null,
    watch_count: movie.watch_count,
  };
}

export function InlineAddMoviePanel({ onSaved }: Props) {
  const [selected, setSelected] = useState<SelectedMovie | null>(null);
  const [rating, setRating] = useState<number>(4);
  const [watchDate, setWatchDate] = useState<string>(todayDateInput());
  const [showDetails, setShowDetails] = useState(false);
  const [enrichment, setEnrichment] = useState<WatchEnrichmentDraft>(EMPTY_ENRICHMENT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      const payload: Parameters<typeof api.logWatch>[0] = {
        tmdb_id: selected.tmdb_id,
        rating,
        watched_at: `${watchDate}T12:00:00Z`,
      };
      if (showDetails) {
        if (enrichment.notes.trim()) payload.notes = enrichment.notes.trim();
        if (enrichment.wouldNotRewatch) payload.would_not_rewatch = true;
        if (enrichment.watchFormat) payload.watch_format = enrichment.watchFormat;
        if (enrichment.isFavorite) payload.is_favorite = true;
        const parsedTags = parseTagsInput(enrichment.tagsText);
        if (parsedTags.length > 0) payload.tags = parsedTags;
      }
      await api.logWatch(payload);
      setSelected(null);
      setRating(4);
      setWatchDate(todayDateInput());
      setShowDetails(false);
      setEnrichment(EMPTY_ENRICHMENT);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save watch.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card inline-composer" aria-label="Add a watched movie">
      <div className="inline-composer-header">
        <h2 className="card-title">Log a Movie</h2>
        <span className="muted">
          {selected ? "Rate and save your watch" : "Search by title to log a watch or rewatch"}
        </span>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      {!selected ? (
        <MovieAutocomplete
          onSelect={(movie) => {
            setSelected(toSelected(movie));
            setRating(movie.current_rating ?? 4);
            setWatchDate(todayDateInput());
            setError(null);
          }}
        />
      ) : (
        <form onSubmit={handleSubmit} className="inline-selected-form">
          <div className="inline-selected-movie">
            <PosterArtwork posterUrl={selected.poster_url} title={selected.title} size="md" />
            <div className="inline-selected-info">
              <div className="inline-selected-title">
                <strong>{selected.title}</strong>
                {selected.year ? <span className="muted"> ({selected.year})</span> : null}
              </div>
              {selected.watch_count > 0 && (
                <span className="badge">
                  Previously watched {selected.watch_count}{" "}
                  {selected.watch_count === 1 ? "time" : "times"}
                </span>
              )}
              <div>
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => {
                    setSelected(null);
                    setShowDetails(false);
                    setEnrichment(EMPTY_ENRICHMENT);
                    setError(null);
                  }}
                >
                  Choose different movie
                </button>
              </div>
            </div>
          </div>

          <div className="inline-controls-row">
            <div className="field-row">
              <span className="muted">Your Rating</span>
              <StarRating value={rating} onChange={setRating} size="lg" label="Your rating" />
            </div>

            <label className="field-row">
              <span className="muted">Watch Date</span>
              <input
                type="date"
                className="input"
                value={watchDate}
                max={todayDateInput()}
                onChange={(e) => setWatchDate(e.target.value)}
                required
              />
            </label>

            <button
              type="button"
              className="btn"
              aria-expanded={showDetails}
              disabled={saving}
              onClick={() => setShowDetails((prev) => !prev)}
            >
              {showDetails ? "− Hide details" : "+ Add details"}
            </button>

            <div className="inline-submit-wrap">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <LoadingSpinner size="sm" label="Saving..." inline /> : "Save Watch"}
              </button>
            </div>
          </div>

          {showDetails && (
            <WatchEnrichmentFields draft={enrichment} disabled={saving} onChange={setEnrichment} />
          )}
        </form>
      )}
    </section>
  );
}
