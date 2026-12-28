import { useRef } from "react";
import type { WatchlistItem, WatchlistSort, WatchlistStatus } from "../api/client";
import { setInertOnElement, useExitPresence } from "../hooks/useExitPresence";
import { LoadingSpinner } from "./LoadingSpinner";

export type WatchlistViewMode = "feed" | "list" | "wall";

const STATUS_HEADINGS: Record<WatchlistStatus, string> = {
  unwatched: "Unwatched Recommendations",
  watched: "Watched Recommendations",
  all: "All Recommendations",
};

const UNWATCHED_SORT_HEADINGS: Record<WatchlistSort, string> = {
  recent: "Unwatched Recommendations",
  oldest: "Oldest Recommendations",
  tmdb_rating: "Highest TMDB Score",
  runtime: "Shortest Runtime",
  title: "Watchlist (A–Z)",
  year: "By Release Year",
};

export function WatchlistPickBanner({
  pickItem,
  pickError,
  onInspectMovie,
  onLogWatch,
  onDismiss,
}: {
  pickItem: WatchlistItem | null;
  pickError: string | null;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
  onLogWatch?: (item: WatchlistItem, triggerEl: HTMLElement) => void;
  onDismiss?: () => void;
}) {
  const lastPickRef = useRef<WatchlistItem | null>(null);
  if (pickItem) {
    lastPickRef.current = pickItem;
  }
  const { mounted, phase, isClosing } = useExitPresence(Boolean(pickItem), 180);
  const displayPick = pickItem ?? lastPickRef.current;

  return (
    <>
      {mounted && displayPick && (
        <div
          ref={(el) => setInertOnElement(el, isClosing)}
          className="card rewatch-pick-banner"
          data-state={phase}
          aria-hidden={isClosing || undefined}
          style={isClosing ? { pointerEvents: "none" } : undefined}
          role="region"
          aria-label="Watchlist suggestion"
        >
          <div className="header-actions" style={{ justifyContent: "space-between", width: "100%" }}>
            <div>
              <strong>Tonight&apos;s Watchlist Pick:</strong>{" "}
              <button
                type="button"
                className="btn-link"
                onClick={(e) => onInspectMovie(displayPick.movie_id, e.currentTarget)}
              >
                {displayPick.title}
              </button>
              {displayPick.year ? ` (${displayPick.year})` : ""}
              {(displayPick.recommended_by?.length ?? 0) > 0 && (
                <span className="muted">
                  {" "}
                  · Recommended by {(displayPick.recommended_by ?? []).join(", ")}
                </span>
              )}
            </div>
            <div className="header-actions">
              {onLogWatch && (
                <button
                  type="button"
                  className="btn btn-chip btn-primary"
                  onClick={(e) => onLogWatch(displayPick, e.currentTarget)}
                >
                  + Log Watch
                </button>
              )}
              {onDismiss && (
                <button type="button" className="btn" onClick={onDismiss}>
                  Dismiss
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {pickError && (
        <div className="error-banner" role="status">
          {pickError}
        </div>
      )}
    </>
  );
}

export function WatchlistToolbar({
  total,
  unwatchedTotal,
  status,
  loading,
  sort,
  viewMode,
  hasNonStatusFilters,
  picking,
  onSortChange,
  onViewModeChange,
  onPickWatch,
}: {
  total: number;
  unwatchedTotal: number;
  status: WatchlistStatus;
  loading: boolean;
  sort: WatchlistSort;
  viewMode: WatchlistViewMode;
  hasNonStatusFilters: boolean;
  picking: boolean;
  onSortChange: (sort: WatchlistSort) => void;
  onViewModeChange: (mode: WatchlistViewMode) => void;
  onPickWatch?: () => Promise<void>;
}) {
  const heading = hasNonStatusFilters
    ? "Filtered Recommendations"
    : status === "unwatched"
      ? UNWATCHED_SORT_HEADINGS[sort]
      : STATUS_HEADINGS[status];

  return (
    <div className="section-header">
      <div className="header-actions">
        <h2 className="section-title">
          {heading} <span className="muted">({total})</span>
        </h2>
        {loading && <LoadingSpinner size="sm" label="Updating..." inline />}
      </div>
      <div className="header-actions">
        {onPickWatch && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={picking || unwatchedTotal === 0}
            onClick={() => void onPickWatch()}
          >
            {picking ? <LoadingSpinner size="sm" label="Picking..." inline /> : "Pick a Watch"}
          </button>
        )}

        <div className="view-mode-toggle" role="group" aria-label="Watchlist view mode">
          <button
            type="button"
            className={`btn btn-chip ${viewMode === "feed" ? "btn-active" : ""}`}
            aria-pressed={viewMode === "feed"}
            onClick={() => onViewModeChange("feed")}
          >
            Detailed Feed
          </button>
          <button
            type="button"
            className={`btn btn-chip ${viewMode === "list" ? "btn-active" : ""}`}
            aria-pressed={viewMode === "list"}
            onClick={() => onViewModeChange("list")}
          >
            Compact List
          </button>
          <button
            type="button"
            className={`btn btn-chip ${viewMode === "wall" ? "btn-active" : ""}`}
            aria-pressed={viewMode === "wall"}
            onClick={() => onViewModeChange("wall")}
          >
            Poster Wall
          </button>
        </div>

        <label className="sort-control">
          <span className="muted">Sort by</span>
          <select
            className="input"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as WatchlistSort)}
          >
            <option value="recent">Recently Recommended</option>
            <option value="oldest">Oldest Recommendations</option>
            <option value="tmdb_rating">Highest TMDB Score</option>
            <option value="runtime">Shortest Runtime</option>
            <option value="title">Title (A–Z)</option>
            <option value="year">Release Year</option>
          </select>
        </label>
      </div>
    </div>
  );
}

export function WatchlistEmptyState({
  hasActiveFilters,
  onClearFilters,
}: {
  hasActiveFilters: boolean;
  onClearFilters?: () => void;
}) {
  return (
    <section
      className="card"
      aria-label={hasActiveFilters ? "No matching recommendations" : "Empty watchlist"}
    >
      <h2 className="card-title">
        {hasActiveFilters
          ? "No recommendations match your filters"
          : "Your watchlist is empty"}
      </h2>
      <p className="muted">
        {hasActiveFilters
          ? "Try broadening your search, switching status, or clearing active filters."
          : "Use the search bar above to save a movie recommendation."}
      </p>
      {hasActiveFilters && onClearFilters && (
        <div>
          <button type="button" className="btn" onClick={onClearFilters}>
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}
