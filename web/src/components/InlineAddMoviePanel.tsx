import { useEffect, useState } from "react";
import { api, type MovieSearchResult } from "../api/client";
import { MovieAutocomplete } from "./MovieAutocomplete";
import { PosterArtwork } from "./PosterArtwork";
import { StarRating } from "./StarRating";

export type SelectedMovieTarget = {
  tmdb_id: number;
  title: string;
  year: number | null;
  poster_url: string | null;
  current_rating: number | null;
  watch_count: number;
};

type Props = {
  rewatchTarget: SelectedMovieTarget | null;
  onClearRewatch: () => void;
  onSaved: () => Promise<void>;
};

function todayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toTarget(movie: MovieSearchResult): SelectedMovieTarget {
  return {
    tmdb_id: movie.tmdb_id,
    title: movie.title,
    year: movie.year ?? null,
    poster_url: movie.poster_url ?? null,
    current_rating: movie.current_rating ?? null,
    watch_count: movie.watch_count,
  };
}

export function InlineAddMoviePanel({ rewatchTarget, onClearRewatch, onSaved }: Props) {
  const [selected, setSelected] = useState<SelectedMovieTarget | null>(rewatchTarget);
  const [rating, setRating] = useState<number>(4);
  const [watchDate, setWatchDate] = useState<string>(todayDateInput());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (rewatchTarget) {
      setSelected(rewatchTarget);
      setRating(rewatchTarget.current_rating ?? 4);
      setWatchDate(todayDateInput());
      setError(null);
    }
  }, [rewatchTarget]);

  const handleChooseDifferent = () => {
    setSelected(null);
    setError(null);
    onClearRewatch();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      await api.logWatch({
        tmdb_id: selected.tmdb_id,
        rating,
        watched_at: `${watchDate}T12:00:00Z`,
      });
      setSelected(null);
      setRating(4);
      setWatchDate(todayDateInput());
      onClearRewatch();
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
          {selected ? "Rate and save your watch" : "Search by title to add or rewatch"}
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
            setSelected(toTarget(movie));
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
                  onClick={handleChooseDifferent}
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

            <div className="inline-submit-wrap">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save Watch"}
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
