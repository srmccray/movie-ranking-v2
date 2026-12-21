import { useEffect, useRef } from "react";
import { api, type WatchFeedPage } from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieCard } from "./MovieCard";

export type WatchSort = "recent" | "oldest" | "rating" | "title" | "year";

type Props = {
  pageData: WatchFeedPage | null;
  loading: boolean;
  loadingMore?: boolean;
  sort: WatchSort;
  onSortChange: (sort: WatchSort) => void;
  onRefresh: () => Promise<void>;
  onLoadMore?: () => Promise<void>;
};

export function LibraryView({
  pageData,
  loading,
  loadingMore = false,
  sort,
  onSortChange,
  onRefresh,
  onLoadMore,
}: Props) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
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
      <div className="loading-stack" aria-busy="true" aria-label="Loading library">
        <div className="card">
          <LoadingSpinner size="md" label="Loading your watch library..." />
        </div>
        <div className="card-grid">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      </div>
    );
  }

  if (!pageData || pageData.items.length === 0) {
    return (
      <section className="card" aria-label="Empty library">
        <h2 className="card-title">Your watch library is empty</h2>
        <p className="muted">
          Use the search bar above to find a movie and log your first rating.
        </p>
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
    <section aria-label="Watched movies">
      <div className="section-header">
        <div className="header-actions">
          <h2 className="section-title">
            Recently Watched <span className="muted">({pageData.total})</span>
          </h2>
          {loading && <LoadingSpinner size="sm" label="Updating..." inline />}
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

      <div className={`movie-list-grid ${loading ? "grid-busy" : ""}`} aria-busy={loading}>
        {pageData.items.map((tile) => (
          <MovieCard
            key={tile.watch_id}
            tile={tile}
            onUpdated={onRefresh}
            onDelete={async (watchId) => {
              await api.deleteWatch(watchId);
              await onRefresh();
            }}
          />
        ))}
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
    </section>
  );
}
