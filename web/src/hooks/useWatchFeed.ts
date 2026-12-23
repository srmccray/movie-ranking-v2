import { useCallback, useRef, useState } from "react";
import {
  api,
  type BulkEditWatchesPayload,
  type LibraryEntry,
  type WatchFeedPage,
  type WatchFilters,
  type WatchTile,
} from "../api/client";
import type { WatchSort } from "../components/LibraryView";

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

export function hasAnyWatchFilter(filters: WatchFilters): boolean {
  return Boolean(
    filters.q?.trim() ||
      filters.rating !== undefined ||
      filters.min_rating !== undefined ||
      filters.genre_id !== undefined ||
      filters.rewatches_only ||
      filters.favorites_only ||
      filters.tag?.trim() ||
      filters.watched_with?.trim() ||
      filters.watch_format ||
      filters.exclude_would_not_rewatch,
  );
}

export function useWatchFeed() {
  const [sort, setSort] = useState<WatchSort>("recent");
  const [filters, setFilters] = useState<WatchFilters>({});
  const [feedPage, setFeedPage] = useState<WatchFeedPage | null>(null);
  const [loadingLib, setLoadingLib] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [rewatchPick, setRewatchPick] = useState<LibraryEntry | null>(null);
  const [rewatchPickError, setRewatchPickError] = useState<string | null>(null);
  const [pickingRewatch, setPickingRewatch] = useState(false);

  const sortRef = useRef<WatchSort>("recent");
  const filtersRef = useRef<WatchFilters>({});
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
        const data = await api.listWatches(
          page,
          pageSize,
          activeSort,
          controller.signal,
          filtersRef.current,
        );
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
      const data = await api.listWatches(
        nextPage,
        12,
        sortRef.current,
        controller.signal,
        filtersRef.current,
      );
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

  const patchWatchOptimistically = useCallback(
    async (
      watchId: string,
      entryId: string,
      payload: Parameters<typeof api.editWatch>[1],
    ) => {
      const prev = feedRef.current;
      if (prev) {
        const nextItems = prev.items.map((tile) => {
          const sameWatch = tile.watch_id === watchId;
          const sameEntry = tile.entry_id === entryId;
          if (!sameWatch && !sameEntry) return tile;
          return {
            ...tile,
            rating: sameWatch && payload.rating !== undefined ? payload.rating : tile.rating,
            watched_at:
              sameWatch && payload.watched_at !== undefined ? payload.watched_at : tile.watched_at,
            notes: sameWatch && payload.notes !== undefined ? payload.notes : tile.notes,
            would_not_rewatch:
              sameWatch && payload.would_not_rewatch !== undefined
                ? payload.would_not_rewatch
                : tile.would_not_rewatch,
            watch_format:
              sameWatch && payload.watch_format !== undefined
                ? (payload.watch_format as WatchTile["watch_format"])
                : tile.watch_format,
            watched_with:
              sameWatch && payload.watched_with !== undefined
                ? payload.watched_with
                : tile.watched_with,
            is_favorite:
              sameEntry && payload.is_favorite !== undefined
                ? payload.is_favorite
                : tile.is_favorite,
            tags: sameEntry && payload.tags !== undefined ? payload.tags : tile.tags,
          };
        });
        updateFeed({ ...prev, items: nextItems });
      }
      try {
        const updated = await api.editWatch(watchId, payload);
        const latest = feedRef.current;
        if (latest) {
          const reconciledItems = latest.items.map((tile) => {
            const sameEntry = tile.entry_id === updated.id || tile.entry_id === entryId;
            if (!sameEntry) return tile;
            const sameWatch = tile.watch_id === watchId;
            const matchedWatch = sameWatch
              ? (updated.watches ?? []).find((w) => w.id === watchId)
              : undefined;
            return {
              ...tile,
              is_favorite:
                payload.is_favorite !== undefined || updated.is_favorite !== undefined
                  ? Boolean(updated.is_favorite)
                  : tile.is_favorite,
              tags:
                payload.tags !== undefined
                  ? (updated.tags ?? [])
                  : updated.tags?.length
                    ? updated.tags
                    : tile.tags,
              total_watches: updated.watch_count ?? tile.total_watches,
              ...(matchedWatch
                ? {
                    rating: matchedWatch.rating,
                    watched_at: matchedWatch.watched_at,
                    notes: matchedWatch.notes ?? null,
                    would_not_rewatch: Boolean(matchedWatch.would_not_rewatch),
                    watch_format: matchedWatch.watch_format ?? null,
                    watched_with: matchedWatch.watched_with ?? [],
                  }
                : {}),
            };
          });
          updateFeed({ ...latest, items: reconciledItems });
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
      const entriesById = new Map(res.entries.map((e) => [e.id, e]));
      const watchesById = new Map(
        res.entries.flatMap((e) => (e.watches ?? []).map((w) => [w.id, w] as const)),
      );
      const reconciledItems = latest.items.map((tile) => {
        const entry = entriesById.get(tile.entry_id);
        const w = watchesById.get(tile.watch_id);
        if (!entry && !w) return tile;
        return {
          ...tile,
          ...(entry
            ? {
                is_favorite: Boolean(entry.is_favorite),
                tags: entry.tags ?? tile.tags,
              }
            : {}),
          ...(w
            ? {
                watch_format: w.watch_format ?? null,
                would_not_rewatch: Boolean(w.would_not_rewatch),
                watched_with: w.watched_with ?? [],
              }
            : {}),
        };
      });
      updateFeed({ ...latest, items: reconciledItems });
    },
    [updateFeed],
  );

  const changeSort = useCallback(
    (nextSort: WatchSort) => {
      sortRef.current = nextSort;
      setSort(nextSort);
      void loadWatches(1, nextSort, 12);
    },
    [loadWatches],
  );

  const applyFilters = useCallback(
    (nextFilters: WatchFilters) => {
      filtersRef.current = nextFilters;
      setFilters(nextFilters);
      void loadWatches(1, sortRef.current, 12);
    },
    [loadWatches],
  );

  const clearFilters = useCallback(() => {
    applyFilters({});
  }, [applyFilters]);

  const triggerRewatchPick = useCallback(async () => {
    setPickingRewatch(true);
    setRewatchPickError(null);
    try {
      const picked = await api.pickRewatch(4);
      setRewatchPick(picked);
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
    abortRef.current?.abort();
    reqSeqRef.current += 1;
    sortRef.current = "recent";
    filtersRef.current = {};
    loadingMoreRef.current = false;
    setSort("recent");
    setFilters({});
    updateFeed(null);
    setLoadingLib(false);
    setLoadingMore(false);
    setRewatchPick(null);
    setRewatchPickError(null);
  }, [updateFeed]);

  return {
    sort,
    filters,
    hasActiveFilters: hasAnyWatchFilter(filters),
    feedPage,
    loadingLib,
    loadingMore,
    rewatchPick,
    rewatchPickError,
    pickingRewatch,
    setLoadingLib,
    loadWatches,
    loadMore,
    refreshCurrent,
    patchWatchOptimistically,
    bulkPatchWatches,
    changeSort,
    applyFilters,
    clearFilters,
    triggerRewatchPick,
    dismissRewatchPick,
    resetFeed,
  };
}
