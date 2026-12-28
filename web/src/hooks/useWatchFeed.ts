import { useCallback, useRef, useState } from "react";
import {
  api,
  type BulkEditWatchesPayload,
  type EditWatchPayload,
  type LibraryEntry,
  type WatchFeedPage,
  type WatchFilters,
  type WatchSort,
} from "../api/client";
import { isAbortError, WATCH_FEED_PAGE_SIZE } from "../constants";
import {
  appendUniqueWatchPage,
  applyOptimisticWatchPatch,
  hasAnyWatchFilter,
  reconcileBulkEntriesInFeed,
  reconcileUpdatedEntryInFeed,
} from "./watchFeedReconcile";

export { hasAnyWatchFilter };

export function useWatchFeed() {
  const [sort, setSort] = useState<WatchSort>("recent");
  const [filters, setFilters] = useState<WatchFilters>({});
  const [feedPage, setFeedPage] = useState<WatchFeedPage | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [loadingLib, setLoadingLib] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [rewatchPick, setRewatchPick] = useState<LibraryEntry | null>(null);
  const [rewatchPickError, setRewatchPickError] = useState<string | null>(null);
  const [pickingRewatch, setPickingRewatch] = useState(false);

  const sortRef = useRef<WatchSort>("recent");
  const filtersRef = useRef<WatchFilters>({});
  const feedRef = useRef<WatchFeedPage | null>(null);
  const staleRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const updateFeed = useCallback((next: WatchFeedPage | null) => {
    feedRef.current = next;
    setFeedPage(next);
  }, []);

  const loadWatches = useCallback(
    async (page = 1, sortMode?: WatchSort, pageSize = WATCH_FEED_PAGE_SIZE) => {
      const activeSort = sortMode ?? sortRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++reqSeqRef.current;
      setFeedError(null);
      setLoadingLib(true);
      setLoadingMore(false);
      loadingMoreRef.current = false;
      try {
        const data = await api.listWatches(
          page,
          pageSize,
          activeSort,
          controller.signal,
          filtersRef.current,
        );
        if (reqId === reqSeqRef.current) {
          staleRef.current = false;
          updateFeed(data);
        }
      } catch (err) {
        if (!isAbortError(err) && reqId === reqSeqRef.current) {
          setFeedError(err instanceof Error ? err.message : "Failed to load watches");
        }
      } finally {
        if (reqId === reqSeqRef.current) {
          setLoadingLib(false);
        }
      }
    },
    [updateFeed],
  );

  const loadMore = useCallback(async () => {
    const current = feedRef.current;
    if (!current || loadingMoreRef.current || current.items.length >= current.total) {
      return;
    }
    const nextPage = Math.floor(current.items.length / WATCH_FEED_PAGE_SIZE) + 1;
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqSeqRef.current;
    loadingMoreRef.current = true;
    setFeedError(null);
    setLoadingMore(true);
    try {
      const data = await api.listWatches(
        nextPage,
        WATCH_FEED_PAGE_SIZE,
        sortRef.current,
        controller.signal,
        filtersRef.current,
      );
      if (reqId === reqSeqRef.current) {
        updateFeed(appendUniqueWatchPage(current, data));
      }
    } catch (err) {
      if (!isAbortError(err) && reqId === reqSeqRef.current) {
        setFeedError(err instanceof Error ? err.message : "Failed to load more watches");
      }
    } finally {
      if (reqId === reqSeqRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [updateFeed]);

  const refreshCurrent = useCallback(async () => {
    const loadedCount = feedRef.current?.items.length ?? WATCH_FEED_PAGE_SIZE;
    const preserveSize = Math.min(100, Math.max(WATCH_FEED_PAGE_SIZE, loadedCount));
    await loadWatches(1, sortRef.current, preserveSize);
  }, [loadWatches]);

  const markStale = useCallback(() => {
    staleRef.current = true;
  }, []);

  const ensureLoaded = useCallback(() => {
    if (staleRef.current) {
      staleRef.current = false;
      void refreshCurrent();
    }
  }, [refreshCurrent]);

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
    [updateFeed],
  );

  const bulkPatchWatches = useCallback(
    async (payload: BulkEditWatchesPayload) => {
      const res = await api.bulkEditWatches(payload);
      const latest = feedRef.current;
      if (!latest) return;
      updateFeed(reconcileBulkEntriesInFeed(latest, res));
    },
    [updateFeed],
  );

  const changeSort = useCallback(
    (nextSort: WatchSort) => {
      sortRef.current = nextSort;
      setSort(nextSort);
      void loadWatches(1, nextSort, WATCH_FEED_PAGE_SIZE);
    },
    [loadWatches],
  );

  const applyFilters = useCallback(
    (nextFilters: WatchFilters) => {
      filtersRef.current = nextFilters;
      setFilters(nextFilters);
      void loadWatches(1, sortRef.current, WATCH_FEED_PAGE_SIZE);
    },
    [loadWatches],
  );

  const clearFilters = useCallback(() => { applyFilters({}); }, [applyFilters]);

  const triggerRewatchPick = useCallback(async () => {
    setPickingRewatch(true);
    setRewatchPickError(null);
    try {
      setRewatchPick(await api.pickRewatch(4));
    } catch (err) {
      setRewatchPick(null);
      setRewatchPickError(err instanceof Error ? err.message : "No qualifying 4-5 star movies found.");
    } finally {
      setPickingRewatch(false);
    }
  }, []);

  const dismissRewatchPick = useCallback(() => {
    setRewatchPick(null);
    setRewatchPickError(null);
  }, []);

  const resetFeed = useCallback(() => {
    abortRef.current?.abort();
    reqSeqRef.current += 1;
    sortRef.current = "recent";
    filtersRef.current = {};
    staleRef.current = false;
    loadingMoreRef.current = false;
    setSort("recent");
    setFilters({});
    setFeedError(null);
    updateFeed(null);
    setLoadingLib(false);
    setLoadingMore(false);
    setRewatchPick(null);
    setRewatchPickError(null);
  }, [updateFeed]);

  return {
    sort, filters, hasActiveFilters: hasAnyWatchFilter(filters), feedPage, feedError, loadingLib, loadingMore,
    rewatchPick, rewatchPickError, pickingRewatch, setLoadingLib, loadWatches, loadMore,
    refreshCurrent, markStale, ensureLoaded, patchWatchOptimistically, bulkPatchWatches, changeSort, applyFilters,
    clearFilters, triggerRewatchPick, dismissRewatchPick, resetFeed,
  };
}
