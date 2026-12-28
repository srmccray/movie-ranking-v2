import { useRef } from "react";
import type { LibraryEntry, WatchSort } from "../api/client";
import { formatRating } from "../constants";
import { useExitPresence, setInertOnElement } from "../hooks/useExitPresence";
import { LoadingSpinner } from "./LoadingSpinner";

export type LibraryViewMode = "feed" | "list" | "wall" | "rank";

const SORT_HEADINGS: Record<WatchSort, string> = {
  recent: "Recently Watched",
  oldest: "Oldest Watches",
  rating: "Highest Rated",
  title: "Movies (A–Z)",
  year: "By Release Year",
};

export function RewatchPickBanner({
  rewatchPick,
  rewatchPickError,
  onInspectMovie,
  onLogRewatch,
  onDismiss,
}: {
  rewatchPick: LibraryEntry | null;
  rewatchPickError: string | null;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
  onLogRewatch?: (pick: LibraryEntry, triggerEl: HTMLElement) => void;
  onDismiss?: () => void;
}) {
  const lastPickRef = useRef<LibraryEntry | null>(null);
  if (rewatchPick) {
    lastPickRef.current = rewatchPick;
  }
  const { mounted, phase, isClosing } = useExitPresence(Boolean(rewatchPick), 180);
  const displayPick = rewatchPick ?? lastPickRef.current;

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
          aria-label="Rewatch suggestion"
        >
          <div className="header-actions" style={{ justifyContent: "space-between", width: "100%" }}>
            <div>
              <strong>Tonight&apos;s Rewatch Pick:</strong>{" "}
              <button
                type="button"
                className="btn-link"
                onClick={(e) => onInspectMovie(displayPick.movie_id, e.currentTarget)}
              >
                {displayPick.title}
              </button>
              {displayPick.year ? ` (${displayPick.year})` : ""} ·{" "}
              <span className="rating-pill">{formatRating(displayPick.current_rating)} ★</span>
            </div>
            <div className="header-actions">
              {onLogRewatch && (
                <button
                  type="button"
                  className="btn btn-chip btn-primary"
                  onClick={(e) => onLogRewatch(displayPick, e.currentTarget)}
                >
                  + Log Rewatch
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

      {rewatchPickError && (
        <div className="error-banner" role="status">
          {rewatchPickError}
        </div>
      )}
    </>
  );
}

export function LibraryToolbar({
  total,
  loading,
  sort,
  hasActiveFilters,
  viewMode,
  pickingRewatch,
  onSortChange,
  onViewModeChange,
  onPickRewatch,
}: {
  total: number;
  loading: boolean;
  sort: WatchSort;
  hasActiveFilters: boolean;
  viewMode: LibraryViewMode;
  pickingRewatch: boolean;
  onSortChange: (sort: WatchSort) => void;
  onViewModeChange: (mode: LibraryViewMode) => void;
  onPickRewatch?: () => Promise<void>;
}) {
  const heading =
    viewMode === "rank"
      ? "Personal Rankings"
      : hasActiveFilters
        ? "Filtered Watches"
        : SORT_HEADINGS[sort];

  return (
    <div className="section-header">
      <div className="header-actions">
        <h2 className="section-title">
          {heading} <span className="muted">({total})</span>
        </h2>
        {loading && <LoadingSpinner size="sm" label="Updating..." inline />}
      </div>
      <div className="header-actions">
        {onPickRewatch && (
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
        )}

        <div className="view-mode-toggle" role="group" aria-label="Library view mode">
          {(
            [
              ["feed", "Detailed Feed"],
              ["list", "Compact List"],
              ["wall", "Poster Wall"],
              ["rank", "Rank"],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              className={`btn btn-chip ${viewMode === mode ? "btn-active" : ""}`}
              aria-pressed={viewMode === mode}
              onClick={() => onViewModeChange(mode)}
            >
              {label}
            </button>
          ))}
        </div>

        {viewMode !== "rank" && (
          <label className="sort-control">
            <span className="muted">Sort by</span>
            <select
              className="input"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as WatchSort)}
            >
              <option value="recent">Recent Watches</option>
              <option value="oldest">Oldest Watches</option>
              <option value="rating">Highest Rated</option>
              <option value="title">Title (A–Z)</option>
              <option value="year">Release Year</option>
            </select>
          </label>
        )}
      </div>
    </div>
  );
}

export function LibraryEmptyState({
  hasActiveFilters,
  onClearFilters,
}: {
  hasActiveFilters: boolean;
  onClearFilters?: () => void;
}) {
  return (
    <section className="card" aria-label={hasActiveFilters ? "No matching movies" : "Empty library"}>
      <h2 className="card-title">
        {hasActiveFilters ? "No watched movies match your filters" : "Your watch library is empty"}
      </h2>
      <p className="muted">
        {hasActiveFilters
          ? "Try broadening your search or clearing active rating and genre filters."
          : "Use the search bar above to find a movie and log your first rating."}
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
