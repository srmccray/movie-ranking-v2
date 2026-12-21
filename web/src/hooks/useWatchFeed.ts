import { useCallback, useRef, useState } from "react";
import { api, type WatchFeedPage } from "../api/client";
import type { WatchSort } from "../components/LibraryView";

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

export function useWatchFeed() {
  const [sort, setSort] = useState<WatchSort>("recent");
  const [feedPage, setFeedPage] = useState<WatchFeedPage | null>(null);
  const [loadingLib, setLoadingLib] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const sortRef = useRef<WatchSort>("recent");
  const feedRef = useRef<WatchFeedPage | null>(null);
  const loadingMoreRef = useRef(false);
  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const updateFeed = useCallback((next: WatchFeedPage | null) => {
    feedRef.current = next;
    setFeedPage(next);
  }, []);

  const loadWatches = useCallback(
    async (page = 1, sortMode?: WatchSort, pageSize = 12) => {
      const activeSort = sortMode ?? sortRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++reqSeqRef.current;
      setLoadingLib(true);
      setLoadingMore(false);
      loadingMoreRef.current = false;
      try {
        const data = await api.listWatches(page, pageSize, activeSort, controller.signal);
        if (reqId === reqSeqRef.current) {
          updateFeed(data);
        }
      } catch (err) {
        if (!isAbortError(err) && reqId === reqSeqRef.current) {
          throw err;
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
    const nextPage = Math.floor(current.items.length / 12) + 1;
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = reqSeqRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const data = await api.listWatches(nextPage, 12, sortRef.current, controller.signal);
      if (reqId === reqSeqRef.current) {
        const seen = new Set(current.items.map((item) => item.watch_id));
        const appended = data.items.filter((item) => !seen.has(item.watch_id));
        updateFeed({
          page: data.page,
          page_size: 12,
          total: data.total,
          items: [...current.items, ...appended],
        });
      }
    } catch (err) {
      if (!isAbortError(err) && reqId === reqSeqRef.current) {
        throw err;
      }
    } finally {
      if (reqId === reqSeqRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [updateFeed]);

  const refreshCurrent = useCallback(async () => {
    const loadedCount = feedRef.current?.items.length ?? 12;
    const preserveSize = Math.min(100, Math.max(12, loadedCount));
    await loadWatches(1, sortRef.current, preserveSize);
  }, [loadWatches]);

  const changeSort = useCallback(
    (nextSort: WatchSort) => {
      sortRef.current = nextSort;
      setSort(nextSort);
      void loadWatches(1, nextSort, 12);
    },
    [loadWatches],
  );

  const resetFeed = useCallback(() => {
    abortRef.current?.abort();
    reqSeqRef.current += 1;
    sortRef.current = "recent";
    loadingMoreRef.current = false;
    setSort("recent");
    updateFeed(null);
    setLoadingLib(false);
    setLoadingMore(false);
  }, [updateFeed]);

  return {
    sort,
    feedPage,
    loadingLib,
    loadingMore,
    setLoadingLib,
    loadWatches,
    loadMore,
    refreshCurrent,
    changeSort,
    resetFeed,
  };
}
