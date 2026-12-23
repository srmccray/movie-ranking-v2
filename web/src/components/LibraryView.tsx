import { useCallback, useEffect, useRef, useState } from "react";
import {
  api,
  type BulkEditWatchesPayload,
  type LibraryEntry,
  type MovieDetailResponse,
  type WatchFeedPage,
  type WatchFilters,
} from "../api/client";
import { CompactWatchList } from "./CompactWatchList";
import { LibraryFilterBar } from "./LibraryFilterBar";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieCard } from "./MovieCard";
import { MovieDetailDrawer } from "./MovieDetailDrawer";
import { PosterWallGrid } from "./PosterWallGrid";

export type WatchSort = "recent" | "oldest" | "rating" | "title" | "year";
export type LibraryViewMode = "feed" | "list" | "wall";

type Props = {
  pageData: WatchFeedPage | null;
  loading: boolean;
  loadingMore?: boolean;
  sort: WatchSort;
  filters?: WatchFilters;
  hasActiveFilters?: boolean;
  rewatchPick?: LibraryEntry | null;
  rewatchPickError?: string | null;
  pickingRewatch?: boolean;
  onSortChange: (sort: WatchSort) => void;
  onFiltersChange?: (next: WatchFilters) => void;
  onClearFilters?: () => void;
  onPickRewatch?: () => Promise<void>;
  onDismissRewatchPick?: () => void;
  onPatchWatch?: (
    watchId: string,
    entryId: string,
    payload: Parameters<typeof api.editWatch>[1],
  ) => Promise<void>;
  onBulkPatchWatches?: (payload: BulkEditWatchesPayload) => Promise<void>;
  onRefresh: () => Promise<void>;
  onLoadMore?: () => Promise<void>;
};

export function LibraryView({
  pageData,
  loading,
  loadingMore = false,
  sort,
  filters = {},
  hasActiveFilters = false,
  rewatchPick = null,
  rewatchPickError = null,
  pickingRewatch = false,
  onSortChange,
  onFiltersChange,
  onClearFilters,
  onPickRewatch,
  onDismissRewatchPick,
  onPatchWatch,
  onBulkPatchWatches,
  onRefresh,
  onLoadMore,
}: Props) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<LibraryViewMode>("feed");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailData, setDetailData] = useState<MovieDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [drawerTrigger, setDrawerTrigger] = useState<HTMLElement | null>(null);

  const inspectMovie = useCallback(async (movieId: string, triggerEl: HTMLElement) => {
    setDrawerTrigger(triggerEl);
    setDrawerOpen(true);
    setDetailData(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const detail = await api.getMovieDetail(movieId);
      setDetailData(detail);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Failed to load movie details");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const hasMore = Boolean(pageData && pageData.items.length < pageData.total);

  useEffect(() => {
    if (!hasMore || !onLoadMore || typeof IntersectionObserver === "undefined") {
      return;
    }
    const target = sentinelRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void onLoadMore();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, onLoadMore, pageData?.items.length]);

  if (loading && !pageData) {
    return (
      <div className="card loading-state-card" aria-busy="true" aria-label="Loading library">
        <LoadingSpinner size="md" label="Loading your watch library..." />
      </div>
    );
  }

  const showFilterBar = Boolean(
    onFiltersChange &&
      onClearFilters &&
      onPickRewatch &&
      (hasActiveFilters || (pageData && pageData.total > 0)),
  );

  if (!pageData || pageData.items.length === 0) {
    return (
      <section aria-label="Watched movies" className="movies-page-stack">
        {showFilterBar && onFiltersChange && onClearFilters && (
          <LibraryFilterBar
            filters={filters}
            hasActiveFilters={hasActiveFilters}
            onFiltersChange={onFiltersChange}
            onClearFilters={onClearFilters}
          />
        )}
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
      </section>
    );
  }

  const showBackToTop = pageData.items.length > 12 || pageData.page > 1;

  function scrollToTop() {
    const reduceMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <section aria-label="Watched movies" className="movies-page-stack">
      {showFilterBar && onFiltersChange && onClearFilters && (
        <LibraryFilterBar
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          onFiltersChange={onFiltersChange}
          onClearFilters={onClearFilters}
        />
      )}

      {rewatchPick && (
        <div className="card rewatch-pick-banner" role="region" aria-label="Rewatch suggestion">
          <div className="header-actions" style={{ justifyContent: "space-between", width: "100%" }}>
            <div>
              <strong>Tonight&apos;s Rewatch Pick:</strong>{" "}
              <button
                type="button"
                className="btn-link"
                onClick={(e) => void inspectMovie(rewatchPick.movie_id, e.currentTarget)}
              >
                {rewatchPick.title}
              </button>
              {rewatchPick.year ? ` (${rewatchPick.year})` : ""} ·{" "}
              <span className="rating-pill">{rewatchPick.current_rating} ★</span>
            </div>
            {onDismissRewatchPick && (
              <button type="button" className="btn" onClick={onDismissRewatchPick}>
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      {rewatchPickError && (
        <div className="error-banner" role="status">
          {rewatchPickError}
        </div>
      )}

      <div>
        <div className="section-header">
          <div className="header-actions">
            <h2 className="section-title">
              Recently Watched <span className="muted">({pageData.total})</span>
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
              <button
                type="button"
                className={`btn btn-chip ${viewMode === "feed" ? "btn-active" : ""}`}
                aria-pressed={viewMode === "feed"}
                onClick={() => setViewMode("feed")}
              >
                Detailed Feed
              </button>
              <button
                type="button"
                className={`btn btn-chip ${viewMode === "list" ? "btn-active" : ""}`}
                aria-pressed={viewMode === "list"}
                onClick={() => setViewMode("list")}
              >
                Compact List
              </button>
              <button
                type="button"
                className={`btn btn-chip ${viewMode === "wall" ? "btn-active" : ""}`}
                aria-pressed={viewMode === "wall"}
                onClick={() => setViewMode("wall")}
              >
                Poster Wall
              </button>
            </div>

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
          </div>
        </div>

        <div key={viewMode} className="library-feed-stage">
          {viewMode === "wall" ? (
            <PosterWallGrid
              items={pageData.items}
              onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
            />
          ) : viewMode === "list" ? (
            <CompactWatchList
              items={pageData.items}
              loading={loading}
              onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
              onPatchWatch={onPatchWatch}
              onBulkPatchWatches={onBulkPatchWatches}
              onRefresh={onRefresh}
            />
          ) : (
            <div className={`movie-list-grid ${loading ? "grid-busy" : ""}`} aria-busy={loading}>
              {pageData.items.map((tile) => (
                <MovieCard
                  key={tile.watch_id}
                  tile={tile}
                  onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
                  onPatchWatch={onPatchWatch}
                  onUpdated={onRefresh}
                  onDelete={async (watchId) => {
                    await api.deleteWatch(watchId);
                    await onRefresh();
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="feed-scroll-footer">
          <span className="muted">
            Showing {pageData.items.length} of {pageData.total}
          </span>

          <div className="header-actions">
            {hasMore && onLoadMore && (
              <button
                type="button"
                className="btn"
                disabled={loadingMore}
                onClick={() => void onLoadMore()}
              >
                {loadingMore ? (
                  <LoadingSpinner size="sm" label="Loading more watches..." inline />
                ) : (
                  "Load more watches"
                )}
              </button>
            )}
            {showBackToTop && (
              <button type="button" className="btn" onClick={scrollToTop}>
                Back to top
              </button>
            )}
          </div>
        </div>

        {hasMore && <div ref={sentinelRef} data-testid="feed-scroll-sentinel" aria-hidden="true" />}
      </div>

      <MovieDetailDrawer
        open={drawerOpen}
        detail={detailData}
        loading={detailLoading}
        error={detailError}
        returnFocusTo={drawerTrigger}
        onClose={closeDrawer}
      />
    </section>
  );
}
