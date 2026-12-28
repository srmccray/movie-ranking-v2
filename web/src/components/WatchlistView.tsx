import { useCallback, useEffect, useRef, useState } from "react";
import type {
  BulkEditWatchlistPayload,
  WatchFilters,
  WatchlistFilters,
  WatchlistItem,
  WatchlistPage,
  WatchlistSort,
} from "../api/client";
import { prefersReducedMotion, WATCH_FEED_PAGE_SIZE } from "../constants";
import { useLogWatchComposer } from "../hooks/useLogWatchComposer";
import { useMovieDetailInspector } from "../hooks/useMovieDetailInspector";
import { CompactWatchlistList } from "./CompactWatchlistList";
import { LoadingSpinner } from "./LoadingSpinner";
import { LogWatchModal } from "./LogWatchModal";
import { MovieDetailDrawer } from "./MovieDetailDrawer";
import { WatchlistCard } from "./WatchlistCard";
import { WatchlistFilterBar } from "./WatchlistFilterBar";
import { WatchlistPosterWallGrid } from "./WatchlistPosterWallGrid";
import {
  WatchlistEmptyState,
  WatchlistPickBanner,
  WatchlistToolbar,
  type WatchlistViewMode,
} from "./WatchlistToolbar";

type Props = {
  pageData: WatchlistPage | null;
  feedError?: string | null;
  loading: boolean;
  loadingMore?: boolean;
  sort: WatchlistSort;
  filters?: WatchlistFilters;
  hasActiveFilters?: boolean;
  pickItem?: WatchlistItem | null;
  pickError?: string | null;
  picking?: boolean;
  onSortChange: (sort: WatchlistSort) => void;
  onFiltersChange?: (next: WatchlistFilters) => void;
  onOpenMoviesFilters?: (next: WatchFilters) => void;
  onClearFilters?: () => void;
  onPickWatch?: () => Promise<void>;
  onDismissPick?: () => void;
  onRefresh: () => Promise<void>;
  onRetry?: () => Promise<void>;
  onLoadMore?: () => Promise<void>;
  onBulkPatchWatchlist?: (payload: BulkEditWatchlistPayload) => Promise<void>;
  onWatchLogged?: () => Promise<void>;
};

export function WatchlistView({
  pageData,
  feedError = null,
  loading,
  loadingMore = false,
  sort,
  filters = { status: "unwatched" },
  hasActiveFilters = false,
  pickItem = null,
  pickError = null,
  picking = false,
  onSortChange,
  onFiltersChange,
  onOpenMoviesFilters,
  onClearFilters,
  onPickWatch,
  onDismissPick,
  onRefresh,
  onRetry,
  onLoadMore,
  onBulkPatchWatchlist,
  onWatchLogged,
}: Props) {
  const [viewMode, setViewMode] = useState<WatchlistViewMode>("feed");
  const sentinelRef = useRef<HTMLDivElement | null>(null);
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

  function openLogWatch(item: WatchlistItem, triggerEl: HTMLElement) {
    logComposer.openForMovie(
      {
        tmdb_id: item.tmdb_id,
        title: item.title,
        year: item.year ?? null,
        poster_url: item.poster_url ?? null,
        watch_count: item.watch_count,
        recommended_by: item.recommended_by,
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

  const unwatchedTotal = pageData?.unwatched_total ?? 0;
  const watchedTotal = pageData?.watched_total ?? 0;
  const showFilterBar = Boolean(
    onFiltersChange &&
      onClearFilters &&
      (hasActiveFilters || unwatchedTotal + watchedTotal > 0),
  );
  const hasNonStatusFilters = Boolean(
    filters.q?.trim() ||
      filters.genre_id !== undefined ||
      filters.tag?.trim() ||
      filters.recommended_by?.trim(),
  );

  if (!pageData || pageData.items.length === 0) {
    return (
      <section aria-label="Watchlist recommendations" className="movies-page-stack">
        {showFilterBar && onFiltersChange && onClearFilters && (
          <WatchlistFilterBar
            filters={filters}
            hasActiveFilters={hasActiveFilters}
            unwatchedTotal={unwatchedTotal}
            watchedTotal={watchedTotal}
            onFiltersChange={onFiltersChange}
            onClearFilters={onClearFilters}
          />
        )}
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
          <WatchlistEmptyState
            hasActiveFilters={hasActiveFilters}
            onClearFilters={onClearFilters}
          />
        )}
      </section>
    );
  }

  const showBackToTop = pageData.items.length > WATCH_FEED_PAGE_SIZE || pageData.page > 1;

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  return (
    <section aria-label="Watchlist recommendations" className="movies-page-stack">
      {showFilterBar && onFiltersChange && onClearFilters && (
        <WatchlistFilterBar
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          unwatchedTotal={unwatchedTotal}
          watchedTotal={watchedTotal}
          onFiltersChange={onFiltersChange}
          onClearFilters={onClearFilters}
        />
      )}

      <WatchlistPickBanner
        pickItem={pickItem}
        pickError={pickError}
        onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
        onLogWatch={openLogWatch}
        onDismiss={onDismissPick}
      />

      <div>
        <WatchlistToolbar
          total={pageData.total}
          unwatchedTotal={unwatchedTotal}
          status={filters.status ?? "unwatched"}
          loading={loading}
          sort={sort}
          viewMode={viewMode}
          hasNonStatusFilters={hasNonStatusFilters}
          picking={picking}
          onSortChange={onSortChange}
          onViewModeChange={setViewMode}
          onPickWatch={onPickWatch}
        />

        <div key={viewMode} className="library-feed-stage">
          {viewMode === "list" ? (
            <CompactWatchlistList
              items={pageData.items}
              loading={loading}
              onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
              onLogWatch={openLogWatch}
              onBulkPatchWatchlist={onBulkPatchWatchlist}
              onUpdated={onRefresh}
            />
          ) : viewMode === "wall" ? (
            <WatchlistPosterWallGrid
              items={pageData.items}
              loading={loading}
              onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
            />
          ) : (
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
          )}
        </div>

        {feedError && (
          <div className="error-banner" role="alert">
            <div className="header-actions" style={{ justifyContent: "space-between", width: "100%" }}>
              <span>{feedError}</span>
              <button
                type="button"
                className="btn"
                onClick={() => void (hasMore && onLoadMore ? onLoadMore() : onRefresh())}
              >
                Retry
              </button>
            </div>
          </div>
        )}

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
                  <LoadingSpinner size="sm" label="Loading more..." inline />
                ) : (
                  "Load more"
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

        {hasMore && <div ref={sentinelRef} data-testid="watchlist-scroll-sentinel" aria-hidden="true" />}
      </div>

      <MovieDetailDrawer
        open={drawerOpen}
        detail={detailData}
        loading={detailLoading}
        error={detailError}
        returnFocusTo={drawerTrigger}
        onRefreshMovie={refreshMovie}
        onLibraryMutated={handleWatchSaved}
        onFilterLink={(link) => {
          if (link.target === "watchlist") {
            onFiltersChange?.(link.filters);
          } else {
            onOpenMoviesFilters?.(link.filters);
          }
        }}
        onClose={closeDrawer}
      />
      <LogWatchModal {...logComposer.modalProps} allowSwitchMovie={false} />
    </section>
  );
}
