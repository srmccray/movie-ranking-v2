import { useCallback, useRef, useState } from "react";
import { isAbortError, WATCH_FEED_PAGE_SIZE } from "../constants";

export interface PaginatedPage<TItem> {
  items: TItem[];
  total: number;
}

export interface UsePaginatedFeedOptions<
  TItem,
  TPage extends PaginatedPage<TItem>,
  TSort extends string,
  TFilters,
> {
  initialSort: TSort;
  initialFilters: TFilters;
  initialStale?: boolean;
  pageSize?: number;
  fetchPage: (
    page: number,
    pageSize: number,
    sort: TSort,
    signal: AbortSignal,
    filters: TFilters,
  ) => Promise<TPage>;
  getItemId: (item: TItem) => string;
  normalizeFilters?: (filters: TFilters) => TFilters;
  loadErrorMessage: string;
  loadMoreErrorMessage: string;
}

export function usePaginatedFeed<
  TItem,
  TPage extends PaginatedPage<TItem>,
  TSort extends string,
  TFilters,
>({
  initialSort,
  initialFilters,
  initialStale = false,
  pageSize = WATCH_FEED_PAGE_SIZE,
  fetchPage,
  getItemId,
  normalizeFilters,
  loadErrorMessage,
  loadMoreErrorMessage,
}: UsePaginatedFeedOptions<TItem, TPage, TSort, TFilters>) {
  const [sort, setSort] = useState<TSort>(initialSort);
  const [filters, setFilters] = useState<TFilters>(initialFilters);
  const [feedPage, setFeedPage] = useState<TPage | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const sortRef = useRef<TSort>(initialSort);
  const filtersRef = useRef<TFilters>(initialFilters);
  const feedRef = useRef<TPage | null>(null);
  const staleRef = useRef(initialStale);
  const loadingMoreRef = useRef(false);
  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const fetchPageRef = useRef(fetchPage);
  fetchPageRef.current = fetchPage;
  const getItemIdRef = useRef(getItemId);
  getItemIdRef.current = getItemId;
  const normalizeFiltersRef = useRef(normalizeFilters);
  normalizeFiltersRef.current = normalizeFilters;
  const initialFiltersRef = useRef(initialFilters);
  const initialSortRef = useRef(initialSort);

  const updateFeed = useCallback((next: TPage | null) => {
    feedRef.current = next;
    setFeedPage(next);
  }, []);

  const loadPage = useCallback(
    async (page = 1, sortMode?: TSort, requestedSize = pageSize) => {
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
        const data = await fetchPageRef.current(
          page,
          requestedSize,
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
          setFeedError(err instanceof Error ? err.message : loadErrorMessage);
        }
      } finally {
        if (reqId === reqSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [loadErrorMessage, pageSize, updateFeed],
  );

  const loadMore = useCallback(async () => {
    const current = feedRef.current;
    if (!current || loadingMoreRef.current || current.items.length >= current.total) {
      return;
    }
    const nextPage = Math.floor(current.items.length / pageSize) + 1;
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqSeqRef.current;
    loadingMoreRef.current = true;
    setFeedError(null);
    setLoadingMore(true);
    try {
      const data = await fetchPageRef.current(
        nextPage,
        pageSize,
        sortRef.current,
        controller.signal,
        filtersRef.current,
      );
      if (reqId === reqSeqRef.current) {
        const idFn = getItemIdRef.current;
        const seen = new Set(current.items.map(idFn));
        const merged = [...current.items, ...data.items.filter((item) => !seen.has(idFn(item)))];
        updateFeed({ ...data, items: merged });
      }
    } catch (err) {
      if (!isAbortError(err) && reqId === reqSeqRef.current) {
        setFeedError(err instanceof Error ? err.message : loadMoreErrorMessage);
      }
    } finally {
      if (reqId === reqSeqRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [loadMoreErrorMessage, pageSize, updateFeed]);

  const refreshCurrent = useCallback(async () => {
    const loadedCount = feedRef.current?.items.length ?? pageSize;
    const preserveSize = Math.min(100, Math.max(pageSize, loadedCount));
    await loadPage(1, sortRef.current, preserveSize);
  }, [loadPage, pageSize]);

  const markStale = useCallback(() => {
    staleRef.current = true;
  }, []);

  const ensureLoaded = useCallback(() => {
    if (staleRef.current) {
      staleRef.current = false;
      if (feedRef.current) {
        void refreshCurrent();
      } else {
        void loadPage(1, sortRef.current, pageSize);
      }
    }
  }, [loadPage, pageSize, refreshCurrent]);

  const changeSort = useCallback(
    (nextSort: TSort) => {
      sortRef.current = nextSort;
      setSort(nextSort);
      void loadPage(1, nextSort, pageSize);
    },
    [loadPage, pageSize],
  );

  const applyFilters = useCallback(
    (nextFilters: TFilters) => {
      const normalize = normalizeFiltersRef.current;
      const normalized = normalize ? normalize(nextFilters) : nextFilters;
      filtersRef.current = normalized;
      setFilters(normalized);
      void loadPage(1, sortRef.current, pageSize);
    },
    [loadPage, pageSize],
  );

  const clearFilters = useCallback(() => {
    applyFilters(initialFiltersRef.current);
  }, [applyFilters]);

  const resetBaseFeed = useCallback(() => {
    abortRef.current?.abort();
    reqSeqRef.current += 1;
    sortRef.current = initialSortRef.current;
    filtersRef.current = initialFiltersRef.current;
    staleRef.current = initialStale;
    loadingMoreRef.current = false;
    setSort(initialSortRef.current);
    setFilters(initialFiltersRef.current);
    setFeedError(null);
    updateFeed(null);
    setLoading(false);
    setLoadingMore(false);
  }, [initialStale, updateFeed]);

  return {
    sort,
    filters,
    filtersRef,
    feedPage,
    feedRef,
    feedError,
    loading,
    loadingMore,
    setLoading,
    updateFeed,
    loadPage,
    loadMore,
    refreshCurrent,
    markStale,
    ensureLoaded,
    changeSort,
    applyFilters,
    clearFilters,
    resetBaseFeed,
  };
}
