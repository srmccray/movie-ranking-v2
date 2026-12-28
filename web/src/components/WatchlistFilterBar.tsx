import { useEffect, useRef, useState } from "react";
import type { WatchlistFilters, WatchlistStatus } from "../api/client";
import { TMDB_GENRE_OPTIONS } from "../utils/genreRadar";
import { WatchlistFilterFlyout } from "./WatchlistFilterFlyout";

type Props = {
  filters: WatchlistFilters;
  hasActiveFilters: boolean;
  unwatchedTotal: number;
  watchedTotal: number;
  onFiltersChange: (next: WatchlistFilters) => void;
  onClearFilters: () => void;
};

type ActivePill = {
  key: string;
  label: string;
  removeLabel: string;
  onRemove: () => void;
};

export function WatchlistFilterBar({
  filters,
  hasActiveFilters,
  unwatchedTotal,
  watchedTotal,
  onFiltersChange,
  onClearFilters,
}: Props) {
  const [queryText, setQueryText] = useState(filters.q ?? "");
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const filterBtnRef = useRef<HTMLButtonElement | null>(null);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const onFiltersChangeRef = useRef(onFiltersChange);
  onFiltersChangeRef.current = onFiltersChange;

  useEffect(() => {
    setQueryText(filters.q ?? "");
  }, [filters.q]);

  useEffect(() => {
    const trimmed = queryText.trim();
    const current = (filtersRef.current.q ?? "").trim();
    if (trimmed === current) return;
    const timer = window.setTimeout(() => {
      onFiltersChangeRef.current({ ...filtersRef.current, q: trimmed || undefined });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [queryText]);

  const activeStatus: WatchlistStatus = filters.status ?? "unwatched";
  const allTotal = unwatchedTotal + watchedTotal;
  const advancedCount = [
    filters.genre_id !== undefined,
    Boolean(filters.recommended_by),
    Boolean(filters.tag),
  ].filter(Boolean).length;

  const activePills: ActivePill[] = [];
  if (filters.q) {
    activePills.push({
      key: "q",
      label: `Search: "${filters.q}"`,
      removeLabel: "Remove search filter",
      onRemove: () => {
        setQueryText("");
        onFiltersChange({ ...filters, q: undefined });
      },
    });
  }
  if (activeStatus !== "unwatched") {
    activePills.push({
      key: "status",
      label: `Status: ${activeStatus === "watched" ? "Watched" : "All"}`,
      removeLabel: "Reset status to Unwatched",
      onRemove: () => onFiltersChange({ ...filters, status: "unwatched" }),
    });
  }
  if (filters.genre_id !== undefined) {
    const genreName =
      TMDB_GENRE_OPTIONS.find((g) => g.id === filters.genre_id)?.name ?? `Genre ${filters.genre_id}`;
    activePills.push({
      key: "genre",
      label: `Genre: ${genreName}`,
      removeLabel: `Remove ${genreName} filter`,
      onRemove: () => onFiltersChange({ ...filters, genre_id: undefined }),
    });
  }
  if (filters.recommended_by) {
    activePills.push({
      key: "recommended_by",
      label: `From: ${filters.recommended_by}`,
      removeLabel: `Remove ${filters.recommended_by} recommender filter`,
      onRemove: () => onFiltersChange({ ...filters, recommended_by: undefined }),
    });
  }
  if (filters.tag) {
    activePills.push({
      key: "tag",
      label: `#${filters.tag}`,
      removeLabel: `Remove #${filters.tag} tag filter`,
      onRemove: () => onFiltersChange({ ...filters, tag: undefined }),
    });
  }

  return (
    <>
      <div className="filter-bar card" role="search" aria-label="Filter watchlist">
        <div className="filter-bar-row">
          <div className="filter-search-wrap">
            <input
              type="search"
              className="input filter-search-input"
              aria-label="Search watchlist"
              placeholder="Search titles, directors, cast, recommenders, or notes..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </div>

          <div className="view-mode-toggle" role="group" aria-label="Watchlist status">
            {(
              [
                ["unwatched", `Unwatched (${unwatchedTotal})`],
                ["watched", `Watched (${watchedTotal})`],
                ["all", `All (${allTotal})`],
              ] as const
            ).map(([statusKey, label]) => {
              const active = activeStatus === statusKey;
              return (
                <button
                  key={statusKey}
                  type="button"
                  className={`btn btn-chip ${active ? "btn-active" : ""}`}
                  aria-pressed={active}
                  onClick={() =>
                    onFiltersChange({
                      ...filters,
                      q: queryText.trim() || undefined,
                      status: statusKey,
                    })
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            ref={filterBtnRef}
            type="button"
            className={`btn ${advancedCount > 0 ? "btn-active" : ""}`}
            aria-haspopup="dialog"
            aria-expanded={flyoutOpen}
            onClick={() => setFlyoutOpen(true)}
          >
            {advancedCount > 0 ? `Filters · ${advancedCount}` : "Filters"}
          </button>
        </div>

        {hasActiveFilters && activePills.length > 0 && (
          <div className="filter-pills-bar" role="region" aria-label="Active watchlist filters">
            {activePills.map((pill) => (
              <span key={pill.key} className="badge active-filter-pill">
                <span>{pill.label}</span>
                <button
                  type="button"
                  className="filter-pill-remove"
                  aria-label={pill.removeLabel}
                  onClick={pill.onRemove}
                >
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setQueryText("");
                onClearFilters();
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      <WatchlistFilterFlyout
        open={flyoutOpen}
        filters={filters}
        returnFocusTo={filterBtnRef}
        onApply={onFiltersChange}
        onClose={() => setFlyoutOpen(false)}
      />
    </>
  );
}
