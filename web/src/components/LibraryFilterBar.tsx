import { useEffect, useState } from "react";
import type { WatchFilters } from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";

const GENRE_OPTIONS: ReadonlyArray<{ id: number; name: string }> = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 18, name: "Drama" },
  { id: 14, name: "Fantasy" },
  { id: 27, name: "Horror" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 53, name: "Thriller" },
];

type Props = {
  filters: WatchFilters;
  hasActiveFilters: boolean;
  pickingRewatch: boolean;
  onFiltersChange: (next: WatchFilters) => void;
  onClearFilters: () => void;
  onPickRewatch: () => Promise<void>;
};

export function LibraryFilterBar({
  filters,
  hasActiveFilters,
  pickingRewatch,
  onFiltersChange,
  onClearFilters,
  onPickRewatch,
}: Props) {
  const [queryText, setQueryText] = useState(filters.q ?? "");
  const [tagText, setTagText] = useState(filters.tag ?? "");

  useEffect(() => {
    setQueryText(filters.q ?? "");
  }, [filters.q]);

  useEffect(() => {
    setTagText(filters.tag ?? "");
  }, [filters.tag]);

  useEffect(() => {
    const trimmed = queryText.trim();
    const current = (filters.q ?? "").trim();
    if (trimmed === current) return;
    const timer = window.setTimeout(() => {
      onFiltersChange({ ...filters, q: trimmed || undefined });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [queryText, filters, onFiltersChange]);

  useEffect(() => {
    const trimmed = tagText.trim();
    const current = (filters.tag ?? "").trim();
    if (trimmed === current) return;
    const timer = window.setTimeout(() => {
      onFiltersChange({ ...filters, tag: trimmed || undefined });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [tagText, filters, onFiltersChange]);

  const ratingValue =
    filters.min_rating === 4
      ? "4plus"
      : filters.rating !== undefined
        ? String(filters.rating)
        : "all";

  return (
    <div className="filter-bar card" role="search" aria-label="Filter watched library">
      <div className="filter-bar-row">
        <div className="filter-search-wrap">
          <input
            type="search"
            className="input filter-search-input"
            aria-label="Search watched library"
            placeholder="Search watched titles, directors, or cast..."
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
          />
        </div>

        <select
          className="input"
          aria-label="Filter by rating"
          value={ratingValue}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "all") {
              onFiltersChange({ ...filters, rating: undefined, min_rating: undefined });
            } else if (val === "4plus") {
              onFiltersChange({ ...filters, rating: undefined, min_rating: 4 });
            } else {
              onFiltersChange({ ...filters, rating: Number(val), min_rating: undefined });
            }
          }}
        >
          <option value="all">All Ratings</option>
          <option value="5">5 ★ only</option>
          <option value="4plus">4+ ★</option>
          <option value="4">4 ★ only</option>
          <option value="3">3 ★ only</option>
          <option value="2">2 ★ only</option>
          <option value="1">1 ★ only</option>
        </select>

        <select
          className="input"
          aria-label="Filter by genre"
          value={filters.genre_id !== undefined ? String(filters.genre_id) : "all"}
          onChange={(e) => {
            const val = e.target.value;
            onFiltersChange({
              ...filters,
              genre_id: val === "all" ? undefined : Number(val),
            });
          }}
        >
          <option value="all">All Genres</option>
          {GENRE_OPTIONS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`btn ${filters.rewatches_only ? "btn-active" : ""}`}
          aria-pressed={Boolean(filters.rewatches_only)}
          onClick={() =>
            onFiltersChange({
              ...filters,
              rewatches_only: filters.rewatches_only ? undefined : true,
            })
          }
        >
          Rewatches only
        </button>

        <button
          type="button"
          className={`btn ${filters.favorites_only ? "btn-active" : ""}`}
          aria-pressed={Boolean(filters.favorites_only)}
          onClick={() =>
            onFiltersChange({
              ...filters,
              favorites_only: filters.favorites_only ? undefined : true,
            })
          }
        >
          ♥ Favorites
        </button>

        <button
          type="button"
          className={`btn ${filters.exclude_would_not_rewatch ? "btn-active" : ""}`}
          aria-pressed={Boolean(filters.exclude_would_not_rewatch)}
          onClick={() =>
            onFiltersChange({
              ...filters,
              exclude_would_not_rewatch: filters.exclude_would_not_rewatch ? undefined : true,
            })
          }
        >
          Hide One &amp; Done
        </button>

        <input
          type="text"
          className="input"
          aria-label="Filter by tag"
          placeholder="Tag..."
          style={{ width: 120 }}
          value={tagText}
          onChange={(e) => setTagText(e.target.value)}
        />

        <button
          type="button"
          className="btn btn-primary"
          disabled={pickingRewatch}
          onClick={() => void onPickRewatch()}
        >
          {pickingRewatch ? (
            <LoadingSpinner size="sm" label="Picking..." inline />
          ) : (
            "Pick a Rewatch"
          )}
        </button>

        {hasActiveFilters && (
          <button type="button" className="btn" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
