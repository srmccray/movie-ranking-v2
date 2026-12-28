import { useCallback, useState } from "react";
import {
  api,
  type BulkEditWatchesPayload,
  type EditWatchPayload,
  type LibraryEntry,
  type WatchFeedPage,
  type WatchFilters,
  type WatchSort,
  type WatchTile,
} from "../api/client";
import { usePaginatedFeed } from "./usePaginatedFeed";
import {
  applyOptimisticWatchPatch,
  hasAnyWatchFilter,
  reconcileBulkEntriesInFeed,
  reconcileUpdatedEntryInFeed,
} from "./watchFeedReconcile";

export { hasAnyWatchFilter };

const INITIAL_WATCH_FILTERS: WatchFilters = {};

export function useWatchFeed() {
  const [rewatchPick, setRewatchPick] = useState<LibraryEntry | null>(null);
  const [rewatchPickError, setRewatchPickError] = useState<string | null>(null);
  const [pickingRewatch, setPickingRewatch] = useState(false);

  const feed = usePaginatedFeed<WatchTile, WatchFeedPage, WatchSort, WatchFilters>({
    initialSort: "recent",
    initialFilters: INITIAL_WATCH_FILTERS,
    initialStale: false,
    fetchPage: (page, pageSize, sortMode, signal, filters) =>
      api.listWatches(page, pageSize, sortMode, signal, filters),
    getItemId: (item) => item.watch_id,
    loadErrorMessage: "Failed to load watches",
    loadMoreErrorMessage: "Failed to load more watches",
  });

  const { feedRef, updateFeed, resetBaseFeed } = feed;

  const patchWatchOptimistically = useCallback(
    async (watchId: string, entryId: string, payload: EditWatchPayload) => {
      const prev = feedRef.current;
      if (prev) {
        updateFeed(applyOptimisticWatchPatch(prev, watchId, entryId, payload));
      }
      try {
        const updated = await api.editWatch(watchId, payload);
        const latest = feedRef.current;
        if (latest) {
          updateFeed(reconcileUpdatedEntryInFeed(latest, watchId, entryId, payload, updated));
        }
      } catch (err) {
        if (prev) {
          updateFeed(prev);
        }
        throw err;
      }
    },
    [feedRef, updateFeed],
  );

  const bulkPatchWatches = useCallback(
    async (payload: BulkEditWatchesPayload) => {
      const res = await api.bulkEditWatches(payload);
      const latest = feedRef.current;
      if (!latest) return;
      updateFeed(reconcileBulkEntriesInFeed(latest, res));
    },
    [feedRef, updateFeed],
  );

  const triggerRewatchPick = useCallback(async () => {
    setPickingRewatch(true);
    setRewatchPickError(null);
    try {
      setRewatchPick(await api.pickRewatch(4));
    } catch (err) {
      setRewatchPick(null);
      setRewatchPickError(
        err instanceof Error ? err.message : "No qualifying 4-5 star movies found.",
      );
    } finally {
      setPickingRewatch(false);
    }
  }, []);

  const dismissRewatchPick = useCallback(() => {
    setRewatchPick(null);
    setRewatchPickError(null);
  }, []);

  const resetFeed = useCallback(() => {
    resetBaseFeed();
    setRewatchPick(null);
    setRewatchPickError(null);
  }, [resetBaseFeed]);

  return {
    sort: feed.sort,
    filters: feed.filters,
    hasActiveFilters: hasAnyWatchFilter(feed.filters),
    feedPage: feed.feedPage,
    feedError: feed.feedError,
    loadingLib: feed.loading,
    loadingMore: feed.loadingMore,
    rewatchPick,
    rewatchPickError,
    pickingRewatch,
    setLoadingLib: feed.setLoading,
    loadWatches: feed.loadPage,
    loadMore: feed.loadMore,
    refreshCurrent: feed.refreshCurrent,
    markStale: feed.markStale,
    ensureLoaded: feed.ensureLoaded,
    patchWatchOptimistically,
    bulkPatchWatches,
    changeSort: feed.changeSort,
    applyFilters: feed.applyFilters,
    clearFilters: feed.clearFilters,
    triggerRewatchPick,
    dismissRewatchPick,
    resetFeed,
  };
}
