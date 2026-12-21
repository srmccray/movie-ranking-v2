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

  const sortRef = useRef<WatchSort>("recent");
  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const loadWatches = useCallback(async (page = 1, sortMode?: WatchSort) => {
    const activeSort = sortMode ?? sortRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++reqSeqRef.current;
    setLoadingLib(true);
    try {
      const data = await api.listWatches(page, 12, activeSort, controller.signal);
      if (reqId === reqSeqRef.current) {
        setFeedPage(data);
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
  }, []);

  const changeSort = useCallback(
    (nextSort: WatchSort) => {
      sortRef.current = nextSort;
      setSort(nextSort);
      void loadWatches(1, nextSort);
    },
    [loadWatches],
  );

  const resetFeed = useCallback(() => {
    abortRef.current?.abort();
    reqSeqRef.current += 1;
    sortRef.current = "recent";
    setSort("recent");
    setFeedPage(null);
    setLoadingLib(false);
  }, []);

  return {
    sort,
    feedPage,
    loadingLib,
    setLoadingLib,
    loadWatches,
    changeSort,
    resetFeed,
  };
}
