import { useCallback } from "react";
import type { WatchlistFilters, WatchlistItem, WatchlistPage, WatchlistSort } from "../api/client";
import { useLogWatchComposer } from "../hooks/useLogWatchComposer";
import { useMovieDetailInspector } from "../hooks/useMovieDetailInspector";
import { LoadingSpinner } from "./LoadingSpinner";
import { LogWatchModal } from "./LogWatchModal";
import { MovieDetailDrawer } from "./MovieDetailDrawer";
import { WatchlistCard } from "./WatchlistCard";

type Props = {
  pageData: WatchlistPage | null;
  feedError?: string | null;
  loading: boolean;
  hasActiveFilters?: boolean;
  sort?: WatchlistSort;
  filters?: WatchlistFilters;
  onClearFilters?: () => void;
  onRefresh: () => Promise<void>;
  onRetry?: () => Promise<void>;
  onWatchLogged?: () => Promise<void>;
};

export function WatchlistView({
  pageData,
  feedError = null,
  loading,
  hasActiveFilters = false,
  onClearFilters,
  onRefresh,
  onRetry,
  onWatchLogged,
}: Props) {
  const {
    open: drawerOpen,
    detail: detailData,
    loading: detailLoading,
    error: detailError,
    triggerEl: drawerTrigger,
    inspectMovie,
    refreshMovie,
    closeInspector: closeDrawer,
  } = useMovieDetailInspector();

  const handleWatchSaved = useCallback(async () => {
    await onRefresh();
    if (onWatchLogged) {
      await onWatchLogged();
    }
  }, [onRefresh, onWatchLogged]);

  const logComposer = useLogWatchComposer(handleWatchSaved);

  function openLogWatch(item: WatchlistItem, triggerEl: HTMLElement) {
    logComposer.openForMovie(
      {
        tmdb_id: item.tmdb_id,
        title: item.title,
        year: item.year ?? null,
        poster_url: item.poster_url ?? null,
        watch_count: item.watch_count,
      },
      triggerEl,
    );
  }

  if (loading && !pageData) {
    return (
      <div className="card loading-state-card" aria-busy="true" aria-label="Loading watchlist">
        <LoadingSpinner size="md" label="Loading your watchlist..." />
      </div>
    );
  }

  if (!pageData || pageData.items.length === 0) {
    return (
      <section aria-label="Watchlist recommendations" className="movies-page-stack">
        {feedError ? (
          <div className="error-banner" role="alert">
            <div className="header-actions" style={{ justifyContent: "space-between", width: "100%" }}>
              <span>{feedError}</span>
              <button
                type="button"
                className="btn"
                onClick={() => void (onRetry ? onRetry() : onRefresh())}
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <section className="card" aria-label={hasActiveFilters ? "No matching recommendations" : "Empty watchlist"}>
            <h2 className="card-title">
              {hasActiveFilters
                ? "No recommendations match your filters"
                : "Your watchlist is empty"}
            </h2>
            <p className="muted">
              {hasActiveFilters
                ? "Try broadening your search or clearing active filters."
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
        )}
      </section>
    );
  }

  return (
    <section aria-label="Watchlist recommendations" className="movies-page-stack">
      <div className="section-header">
        <div className="header-actions">
          <h2 className="section-title">
            Unwatched Recommendations <span className="muted">({pageData.total})</span>
          </h2>
          {loading && <LoadingSpinner size="sm" label="Updating..." inline />}
        </div>
      </div>

      <div className={`movie-list-grid ${loading ? "grid-busy" : ""}`} aria-busy={loading}>
        {pageData.items.map((item) => (
          <WatchlistCard
            key={item.id}
            item={item}
            onUpdated={onRefresh}
            onLogWatch={openLogWatch}
            onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
          />
        ))}
      </div>

      <MovieDetailDrawer
        open={drawerOpen}
        detail={detailData}
        loading={detailLoading}
        error={detailError}
        returnFocusTo={drawerTrigger}
        onRefreshMovie={refreshMovie}
        onLibraryMutated={handleWatchSaved}
        onClose={closeDrawer}
      />
      <LogWatchModal {...logComposer.modalProps} allowSwitchMovie={false} />
    </section>
  );
}
