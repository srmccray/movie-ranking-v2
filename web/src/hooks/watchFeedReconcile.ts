import type {
  BulkEditWatchesResponse,
  EditWatchPayload,
  LibraryEntry,
  WatchFeedPage,
  WatchFilters,
} from "../api/client";
import { WATCH_FEED_PAGE_SIZE } from "../constants";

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
      filters.watch_platform?.trim() ||
      filters.standout_aspect ||
      filters.has_exact_date !== undefined ||
      filters.missing ||
      filters.exclude_would_not_rewatch,
  );
}

export function appendUniqueWatchPage(
  current: WatchFeedPage,
  nextPage: WatchFeedPage,
): WatchFeedPage {
  const seen = new Set(current.items.map((item) => item.watch_id));
  const appended = nextPage.items.filter((item) => !seen.has(item.watch_id));
  return {
    page: nextPage.page,
    page_size: WATCH_FEED_PAGE_SIZE,
    total: nextPage.total,
    items: [...current.items, ...appended],
  };
}

export function applyOptimisticWatchPatch(
  prev: WatchFeedPage,
  watchId: string,
  entryId: string,
  payload: EditWatchPayload,
): WatchFeedPage {
  const nextItems = prev.items.map((tile) => {
    const sameWatch = tile.watch_id === watchId;
    const sameEntry = tile.entry_id === entryId;
    if (!sameWatch && !sameEntry) return tile;
    return {
      ...tile,
      rating: sameWatch && payload.rating != null ? payload.rating : tile.rating,
      watched_at:
        sameWatch && payload.watched_at != null ? payload.watched_at : tile.watched_at,
      notes: sameWatch && payload.notes !== undefined ? payload.notes : tile.notes,
      would_not_rewatch:
        sameWatch && payload.would_not_rewatch != null
          ? payload.would_not_rewatch
          : tile.would_not_rewatch,
      watch_format:
        sameWatch && payload.watch_format !== undefined
          ? payload.watch_format
          : tile.watch_format,
      watch_platform:
        sameWatch && payload.watch_platform !== undefined
          ? payload.watch_platform
          : tile.watch_platform,
      standout_aspects:
        sameWatch && payload.standout_aspects != null
          ? payload.standout_aspects
          : tile.standout_aspects,
      has_exact_date:
        sameWatch && payload.has_exact_date != null
          ? payload.has_exact_date
          : tile.has_exact_date,
      watched_with:
        sameWatch && payload.watched_with != null
          ? payload.watched_with
          : tile.watched_with,
      is_favorite:
        sameEntry && payload.is_favorite != null
          ? payload.is_favorite
          : tile.is_favorite,
      tags: sameEntry && payload.tags != null ? payload.tags : tile.tags,
    };
  });
  return { ...prev, items: nextItems };
}

export function reconcileUpdatedEntryInFeed(
  latest: WatchFeedPage,
  watchId: string,
  entryId: string,
  payload: EditWatchPayload,
  updated: LibraryEntry,
): WatchFeedPage {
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
            watch_platform: matchedWatch.watch_platform ?? null,
            standout_aspects: matchedWatch.standout_aspects ?? [],
            has_exact_date: matchedWatch.has_exact_date ?? true,
            watched_with: matchedWatch.watched_with ?? [],
          }
        : {}),
    };
  });
  return { ...latest, items: reconciledItems };
}

export function reconcileBulkEntriesInFeed(
  latest: WatchFeedPage,
  res: BulkEditWatchesResponse,
): WatchFeedPage {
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
            watch_platform: w.watch_platform ?? null,
            standout_aspects: w.standout_aspects ?? [],
            has_exact_date: w.has_exact_date ?? true,
            would_not_rewatch: Boolean(w.would_not_rewatch),
            watched_with: w.watched_with ?? [],
          }
        : {}),
    };
  });
  return { ...latest, items: reconciledItems };
}
