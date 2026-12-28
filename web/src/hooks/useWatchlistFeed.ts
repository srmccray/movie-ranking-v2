import { useCallback, useRef, useState } from "react";
import {
  api,
  type BulkEditWatchlistPayload,
  type WatchlistFilters,
  type WatchlistItem,
  type WatchlistPage,
  type WatchlistSort,
} from "../api/client";
import { isAbortError, WATCH_FEED_PAGE_SIZE } from "../constants";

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

export function useWatchlistFeed() {
  const [sort, setSort] = useState<WatchlistSort>("recent");
  const [filters, setFilters] = useState<WatchlistFilters>(DEFAULT_FILTERS);
  const [feedPage, setFeedPage] = useState<WatchlistPage | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pickItem, setPickItem] = useState<WatchlistItem | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  const sortRef = useRef<WatchlistSort>("recent");
  const filtersRef = useRef<WatchlistFilters>(DEFAULT_FILTERS);
  const feedRef = useRef<WatchlistPage | null>(null);
  const staleRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const updateFeed = useCallback((next: WatchlistPage | null) => {
    feedRef.current = next;
    setFeedPage(next);
  }, []);

  const loadWatchlist = useCallback(
    async (page = 1, sortMode?: WatchlistSort, pageSize = WATCH_FEED_PAGE_SIZE) => {
      const activeSort = sortMode ?? sortRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++reqSeqRef.current;
      setFeedError(null);
      setLoading(true);
      setLoadingMore(false);
      loadingMoreRef.current = false;
      try {
        const data = await api.listWatchlist(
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
          setFeedError(err instanceof Error ? err.message : "Failed to load watchlist");
        }
      } finally {
        if (reqId === reqSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [updateFeed],
  );

  const ensureLoaded = useCallback(() => {
    if (staleRef.current || !feedRef.current) {
      void loadWatchlist(1, sortRef.current, WATCH_FEED_PAGE_SIZE);
    }
  }, [loadWatchlist]);

  const markStale = useCallback(() => {
    staleRef.current = true;
  }, []);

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
      const data = await api.listWatchlist(
        nextPage,
        WATCH_FEED_PAGE_SIZE,
        sortRef.current,
        controller.signal,
        filtersRef.current,
      );
      if (reqId === reqSeqRef.current) {
        const seen = new Set(current.items.map((item) => item.id));
        const merged = [...current.items, ...data.items.filter((item) => !seen.has(item.id))];
        updateFeed({ ...data, items: merged });
      }
    } catch (err) {
      if (!isAbortError(err) && reqId === reqSeqRef.current) {
        setFeedError(err instanceof Error ? err.message : "Failed to load more watchlist items");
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
    await loadWatchlist(1, sortRef.current, preserveSize);
  }, [loadWatchlist]);

  const bulkPatchWatchlist = useCallback(
    async (payload: BulkEditWatchlistPayload) => {
      await api.bulkEditWatchlist(payload);
      await refreshCurrent();
    },
    [refreshCurrent],
  );

  const changeSort = useCallback(
    (nextSort: WatchlistSort) => {
      sortRef.current = nextSort;
      setSort(nextSort);
      void loadWatchlist(1, nextSort, WATCH_FEED_PAGE_SIZE);
    },
    [loadWatchlist],
  );

  const applyFilters = useCallback(
    (nextFilters: WatchlistFilters) => {
      const normalized = { status: nextFilters.status ?? "unwatched", ...nextFilters };
      filtersRef.current = normalized;
      setFilters(normalized);
      void loadWatchlist(1, sortRef.current, WATCH_FEED_PAGE_SIZE);
    },
    [loadWatchlist],
  );

  const clearFilters = useCallback(() => {
    applyFilters(DEFAULT_FILTERS);
  }, [applyFilters]);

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
  }, []);

  const dismissPick = useCallback(() => {
    setPickItem(null);
    setPickError(null);
  }, []);

  const resetFeed = useCallback(() => {
    abortRef.current?.abort();
    reqSeqRef.current += 1;
    sortRef.current = "recent";
    filtersRef.current = DEFAULT_FILTERS;
    staleRef.current = true;
    loadingMoreRef.current = false;
    setSort("recent");
    setFilters(DEFAULT_FILTERS);
    setFeedError(null);
    updateFeed(null);
    setLoading(false);
    setLoadingMore(false);
    setPickItem(null);
    setPickError(null);
  }, [updateFeed]);

  return {
    sort,
    filters,
    hasActiveFilters: hasActiveWatchlistFilter(filters),
    feedPage,
    feedError,
    loading,
    loadingMore,
    pickItem,
    pickError,
    picking,
    ensureLoaded,
    markStale,
    loadWatchlist,
    loadMore,
    refreshCurrent,
    bulkPatchWatchlist,
    changeSort,
    applyFilters,
    clearFilters,
    triggerPick,
    dismissPick,
    resetFeed,
  };
}
