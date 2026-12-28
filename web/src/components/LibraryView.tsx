import { useEffect, useRef, useState } from "react";
import {
  api,
  type BulkEditWatchesPayload,
  type EditWatchPayload,
  type LibraryEntry,
  type WatchFeedPage,
  type WatchFilters,
  type WatchSort,
  type WatchlistFilters,
} from "../api/client";
import { prefersReducedMotion, WATCH_FEED_PAGE_SIZE } from "../constants";
import { useLogWatchComposer } from "../hooks/useLogWatchComposer";
import { useMovieDetailInspector } from "../hooks/useMovieDetailInspector";
import { CompactWatchList } from "./CompactWatchList";
import { LibraryFilterBar } from "./LibraryFilterBar";
import { LibraryEmptyState, LibraryToolbar, RewatchPickBanner, type LibraryViewMode } from "./LibraryToolbar";
import { LoadingSpinner } from "./LoadingSpinner";
import { LogWatchModal } from "./LogWatchModal";
import { MovieCard } from "./MovieCard";
import { MovieDetailDrawer } from "./MovieDetailDrawer";
import { PosterWallGrid } from "./PosterWallGrid";
import { RankArenaView } from "./RankArenaView";

export type { WatchSort, LibraryViewMode };

type Props = {
  pageData: WatchFeedPage | null;
  feedError?: string | null;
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
  onOpenWatchlistFilters?: (next: WatchlistFilters) => void;
  onClearFilters?: () => void;
  onPickRewatch?: () => Promise<void>;
  onDismissRewatchPick?: () => void;
  onPatchWatch?: (
    watchId: string,
    entryId: string,
    payload: EditWatchPayload,
  ) => Promise<void>;
  onBulkPatchWatches?: (payload: BulkEditWatchesPayload) => Promise<void>;
  onRefresh: () => Promise<void>;
  onRetry?: () => Promise<void>;
  onLoadMore?: () => Promise<void>;
};

export function LibraryView({
  pageData,
  feedError = null,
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
  onOpenWatchlistFilters,
  onClearFilters,
  onPickRewatch,
  onDismissRewatchPick,
  onPatchWatch,
  onBulkPatchWatches,
  onRefresh,
  onRetry,
  onLoadMore,
}: Props) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<LibraryViewMode>("feed");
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
  const rewatchComposer = useLogWatchComposer(onRefresh);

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
          <LibraryEmptyState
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
    <section aria-label="Watched movies" className="movies-page-stack">
      {showFilterBar && onFiltersChange && onClearFilters && (
        <LibraryFilterBar
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          onFiltersChange={onFiltersChange}
          onClearFilters={onClearFilters}
        />
      )}

      <RewatchPickBanner
        rewatchPick={rewatchPick}
        rewatchPickError={rewatchPickError}
        onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
        onLogRewatch={(pick, triggerEl) =>
          rewatchComposer.openForMovie(
            {
              tmdb_id: pick.tmdb_id,
              title: pick.title,
              year: pick.year ?? null,
              poster_url: pick.poster_url ?? null,
              watch_count: pick.watch_count,
            },
            triggerEl,
          )
        }
        onDismiss={onDismissRewatchPick}
      />

      <div>
        <LibraryToolbar
          total={pageData.total}
          loading={loading}
          sort={sort}
          hasActiveFilters={hasActiveFilters}
          viewMode={viewMode}
          pickingRewatch={pickingRewatch}
          onSortChange={onSortChange}
          onViewModeChange={setViewMode}
          onPickRewatch={onPickRewatch}
        />

        <div key={viewMode} className="library-feed-stage">
          {viewMode === "rank" ? (
            <RankArenaView
              onInspectMovie={(movieId, triggerEl) => void inspectMovie(movieId, triggerEl)}
            />
          ) : viewMode === "wall" ? (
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

        {viewMode !== "rank" && (
          <div className="feed-scroll-footer">
            <span className="muted">
              Showing {pageData.items.length} of {pageData.total}
            </span>

            <div className="header-actions">
              {hasMore && onLoadMore && (
                <button type="button" className="btn" disabled={loadingMore} onClick={() => void onLoadMore()}>
                  {loadingMore ? <LoadingSpinner size="sm" label="Loading more watches..." inline /> : "Load more watches"}
                </button>
              )}
              {showBackToTop && (
                <button type="button" className="btn" onClick={scrollToTop}>
                  Back to top
                </button>
              )}
            </div>
          </div>
        )}

        {viewMode !== "rank" && hasMore && (
          <div ref={sentinelRef} data-testid="feed-scroll-sentinel" aria-hidden="true" />
        )}
      </div>

      <MovieDetailDrawer
        open={drawerOpen}
        detail={detailData}
        loading={detailLoading}
        error={detailError}
        returnFocusTo={drawerTrigger}
        onRefreshMovie={refreshMovie}
        onLibraryMutated={onRefresh}
        onFilterLink={(link) => {
          if (link.target === "movies") {
            onFiltersChange?.(link.filters);
          } else {
            onOpenWatchlistFilters?.(link.filters);
          }
        }}
        onClose={closeDrawer}
      />
      <LogWatchModal {...rewatchComposer.modalProps} allowSwitchMovie={false} />
    </section>
  );
}
