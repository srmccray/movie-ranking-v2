import { useCallback, useState } from "react";
import {
  api,
  type BulkEditWatchlistPayload,
  type WatchlistFilters,
  type WatchlistItem,
  type WatchlistPage,
  type WatchlistSort,
} from "../api/client";
import { usePaginatedFeed } from "./usePaginatedFeed";

const DEFAULT_FILTERS: WatchlistFilters = { status: "unwatched" };

export function hasActiveWatchlistFilter(filters: WatchlistFilters): boolean {
  return Boolean(
    filters.q?.trim() ||
      filters.genre_id !== undefined ||
      filters.tag?.trim() ||
      filters.recommended_by?.trim() ||
      (filters.status && filters.status !== "unwatched"),
  );
}

const normalizeWatchlistFilters = (nextFilters: WatchlistFilters): WatchlistFilters => ({
  status: nextFilters.status ?? "unwatched",
  ...nextFilters,
});

export function useWatchlistFeed() {
  const [pickItem, setPickItem] = useState<WatchlistItem | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  const feed = usePaginatedFeed<WatchlistItem, WatchlistPage, WatchlistSort, WatchlistFilters>({
    initialSort: "recent",
    initialFilters: DEFAULT_FILTERS,
    initialStale: true,
    fetchPage: (page, pageSize, sortMode, signal, filters) =>
      api.listWatchlist(page, pageSize, sortMode, signal, filters),
    getItemId: (item) => item.id,
    normalizeFilters: normalizeWatchlistFilters,
    loadErrorMessage: "Failed to load watchlist",
    loadMoreErrorMessage: "Failed to load more watchlist items",
  });

  const { filtersRef, refreshCurrent, resetBaseFeed } = feed;

  const bulkPatchWatchlist = useCallback(
    async (payload: BulkEditWatchlistPayload) => {
      await api.bulkEditWatchlist(payload);
      await refreshCurrent();
    },
    [refreshCurrent],
  );

  const triggerPick = useCallback(async () => {
    setPicking(true);
    setPickError(null);
    try {
      const f = filtersRef.current;
      setPickItem(
        await api.pickWatchlist({
          q: f.q,
          genre_id: f.genre_id,
          tag: f.tag,
          recommended_by: f.recommended_by,
        }),
      );
    } catch (err) {
      setPickItem(null);
      setPickError(
        err instanceof Error ? err.message : "No matching unwatched movies found on your watchlist.",
      );
    } finally {
      setPicking(false);
    }
  }, [filtersRef]);

  const dismissPick = useCallback(() => {
    setPickItem(null);
    setPickError(null);
  }, []);

  const resetFeed = useCallback(() => {
    resetBaseFeed();
    setPickItem(null);
    setPickError(null);
  }, [resetBaseFeed]);

  return {
    sort: feed.sort,
    filters: feed.filters,
    hasActiveFilters: hasActiveWatchlistFilter(feed.filters),
    feedPage: feed.feedPage,
    feedError: feed.feedError,
    loading: feed.loading,
    loadingMore: feed.loadingMore,
    pickItem,
    pickError,
    picking,
    ensureLoaded: feed.ensureLoaded,
    markStale: feed.markStale,
    loadWatchlist: feed.loadPage,
    loadMore: feed.loadMore,
    refreshCurrent: feed.refreshCurrent,
    bulkPatchWatchlist,
    changeSort: feed.changeSort,
    applyFilters: feed.applyFilters,
    clearFilters: feed.clearFilters,
    triggerPick,
    dismissPick,
    resetFeed,
  };
}
