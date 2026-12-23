import { useCallback, useRef, useState, type RefObject } from "react";
import { api, type MovieSearchResult } from "../api/client";
import { LogWatchModal, type SelectedWatchMovie } from "./LogWatchModal";
import { MovieAutocomplete } from "./MovieAutocomplete";
import {
  applyDraftToLogWatchPayload,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";

const DEFAULT_NEW_WATCH_ENRICHMENT: WatchEnrichmentDraft = {
  notes: "",
  wouldNotRewatch: false,
  watchFormat: "home",
  isFavorite: false,
  tagsText: "",
  watchedWithText: "",
};

type Props = {
  onSaved: () => Promise<void>;
  searchInputRef?: RefObject<HTMLInputElement>;
};

function todayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toSelected(movie: MovieSearchResult): SelectedWatchMovie {
  return {
    tmdb_id: movie.tmdb_id,
    title: movie.title,
    year: movie.year ?? null,
    poster_url: movie.poster_url ?? null,
    watch_count: movie.watch_count,
  };
}

export function InlineAddMoviePanel({ onSaved, searchInputRef }: Props) {
  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const activeInputRef = searchInputRef ?? internalInputRef;
  const [selected, setSelected] = useState<SelectedWatchMovie | null>(null);
  const [rating, setRating] = useState<number>(0);
  const [watchDate, setWatchDate] = useState<string>(todayDateInput());
  const [showDetails, setShowDetails] = useState(false);
  const [enrichment, setEnrichment] = useState<WatchEnrichmentDraft>(
    DEFAULT_NEW_WATCH_ENRICHMENT,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeAndReset = useCallback(() => {
    setSelected(null);
    setRating(0);
    setShowDetails(false);
    setEnrichment(DEFAULT_NEW_WATCH_ENRICHMENT);
    setError(null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || rating < 1 || rating > 5) return;
    setSaving(true);
    setError(null);
    try {
      const payload = applyDraftToLogWatchPayload(
        {
          tmdb_id: selected.tmdb_id,
          rating,
          watched_at: `${watchDate}T12:00:00Z`,
        },
        enrichment,
      );
      await api.logWatch(payload);
      setSelected(null);
      setRating(0);
      setWatchDate(todayDateInput());
      setShowDetails(false);
      setEnrichment(DEFAULT_NEW_WATCH_ENRICHMENT);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save watch.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <section className="card inline-composer-bar" aria-label="Add a watched movie">
        <div className="inline-composer-header">
          <h2 className="card-title">Log a Movie</h2>
          <span className="muted">Search by title to log a watch or rewatch</span>
        </div>

        <MovieAutocomplete
          inputRef={activeInputRef}
          onSelect={(movie) => {
            setSelected(toSelected(movie));
            setRating(0);
            setWatchDate(todayDateInput());
            setShowDetails(false);
            setEnrichment(DEFAULT_NEW_WATCH_ENRICHMENT);
            setError(null);
          }}
        />
      </section>

      <LogWatchModal
        open={selected !== null}
        movie={selected}
        rating={rating}
        watchDate={watchDate}
        maxDate={todayDateInput()}
        showDetails={showDetails}
        enrichment={enrichment}
        saving={saving}
        error={error}
        returnFocusTo={activeInputRef}
        onRatingChange={setRating}
        onWatchDateChange={setWatchDate}
        onToggleDetails={() => setShowDetails((prev) => !prev)}
        onEnrichmentChange={setEnrichment}
        onSubmit={handleSubmit}
        onClose={closeAndReset}
      />
    </>
  );
}
