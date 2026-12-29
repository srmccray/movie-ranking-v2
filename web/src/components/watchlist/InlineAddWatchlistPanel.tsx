import { useRef, useState, type RefObject } from "react";
import type { MovieSearchResult, WatchlistItem } from "../../api/client";
import { todayDateInput } from "../../constants";
import { AddWatchlistModal, type SelectedWatchlistMovie } from "./AddWatchlistModal";
import { MovieAutocomplete } from "../common/MovieAutocomplete";
import { sortPillsAlphabetically } from "../library/WatchEnrichmentFields";

type Props = {
  onSaved: () => Promise<void>;
  existingItems?: ReadonlyArray<WatchlistItem>;
  searchInputRef?: RefObject<HTMLInputElement>;
};

export function InlineAddWatchlistPanel({
  onSaved,
  existingItems = [],
  searchInputRef,
}: Props) {
  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const activeInputRef = searchInputRef ?? internalInputRef;
  const [selected, setSelected] = useState<SelectedWatchlistMovie | null>(null);
  const [watchedNotice, setWatchedNotice] = useState<string | null>(null);

  function handleSelect(movie: MovieSearchResult) {
    if (movie.watch_count > 0) {
      setWatchedNotice(
        `${movie.title} is already in your watched library (${movie.watch_count}x). Watchlist is for unseen movies.`,
      );
      return;
    }
    setWatchedNotice(null);
    const existing = existingItems.find((item) => item.tmdb_id === movie.tmdb_id);
    setSelected({
      tmdb_id: movie.tmdb_id,
      title: movie.title,
      year: movie.year ?? null,
      poster_url: movie.poster_url ?? null,
      alreadyOnWatchlist: Boolean(movie.on_watchlist || existing),
      initialRecommendedAt: existing ? existing.recommended_at.slice(0, 10) : todayDateInput(),
      initialRecommendedByText: existing
        ? sortPillsAlphabetically(existing.recommended_by).join(", ")
        : "",
      initialTagsText: existing ? sortPillsAlphabetically(existing.tags).join(", ") : "",
      initialNotes: existing?.notes ?? "",
    });
  }

  return (
    <>
      <section className="card inline-composer-bar" aria-label="Add a movie to watchlist">
        <div className="inline-composer-header">
          <h2 className="card-title">Add to Watchlist</h2>
          <span className="muted">Search by title to save a movie recommendation</span>
        </div>

        <MovieAutocomplete
          inputRef={activeInputRef}
          placeholder="Start typing a movie title to add..."
          ariaLabel="Search movies to add to watchlist"
          onSelect={handleSelect}
        />

        {watchedNotice && (
          <div className="badge" role="status" style={{ justifyContent: "space-between", display: "flex", alignItems: "center", gap: 8 }}>
            <span>{watchedNotice}</span>
            <button
              type="button"
              className="btn-link"
              onClick={() => setWatchedNotice(null)}
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      <AddWatchlistModal
        open={selected !== null}
        movie={selected}
        returnFocusTo={activeInputRef}
        onSaved={onSaved}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
