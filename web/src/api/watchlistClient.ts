import { WATCH_FEED_PAGE_SIZE } from "../constants";
import type { components, operations } from "./schema.generated";

export type WatchlistItem = components["schemas"]["WatchlistItemDTO"];
export type WatchlistPage = components["schemas"]["WatchlistPageDTO"];
export type AddWatchlistPayload = components["schemas"]["AddWatchlistRequestDTO"];
export type EditWatchlistPayload = components["schemas"]["EditWatchlistRequestDTO"];
export type BulkEditWatchlistPayload = components["schemas"]["BulkEditWatchlistRequestDTO"];
export type BulkEditWatchlistResponse = components["schemas"]["BulkEditWatchlistResponseDTO"];
export type WatchlistSort = NonNullable<
  NonNullable<operations["list_watchlist_api_v1_library_watchlist_get"]["parameters"]["query"]>["sort"]
>;
export type WatchlistStatus = NonNullable<
  NonNullable<operations["list_watchlist_api_v1_library_watchlist_get"]["parameters"]["query"]>["status"]
>;

export type WatchlistFilters = {
  status?: WatchlistStatus;
  q?: string;
  genre_id?: number;
  tag?: string;
  recommended_by?: string;
};

export type WatchlistRequestDeps = {
  apiFetch: <T>(path: string, init?: RequestInit, allowRefresh?: boolean) => Promise<T>;
  invalidateCaches: (movieId?: string) => void;
};

function buildWatchlistFilterParams(filters?: Omit<WatchlistFilters, "status">): URLSearchParams {
  const params = new URLSearchParams();
  if (filters?.q?.trim()) params.set("q", filters.q.trim());
  if (filters?.genre_id !== undefined) params.set("genre_id", String(filters.genre_id));
  if (filters?.tag?.trim()) params.set("tag", filters.tag.trim());
  if (filters?.recommended_by?.trim()) params.set("recommended_by", filters.recommended_by.trim());
  return params;
}

export function createWatchlistApi({ apiFetch, invalidateCaches }: WatchlistRequestDeps) {
  return {
    listWatchlist: (
      page = 1,
      pageSize = WATCH_FEED_PAGE_SIZE,
      sort: WatchlistSort = "recent",
      signal?: AbortSignal,
      filters?: WatchlistFilters,
    ) => {
      const params = buildWatchlistFilterParams(filters);
      params.set("page", String(page));
      params.set("page_size", String(pageSize));
      params.set("sort", sort);
      params.set("status", filters?.status ?? "unwatched");
      return apiFetch<WatchlistPage>(`/api/v1/library/watchlist?${params.toString()}`, { signal });
    },
    pickWatchlist: (filters?: Omit<WatchlistFilters, "status">) => {
      const params = buildWatchlistFilterParams(filters);
      const qs = params.toString();
      return apiFetch<WatchlistItem>(`/api/v1/library/watchlist/pick${qs ? `?${qs}` : ""}`);
    },
    addToWatchlist: async (payload: AddWatchlistPayload): Promise<WatchlistItem> => {
      const item = await apiFetch<WatchlistItem>("/api/v1/library/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      invalidateCaches(item.movie_id);
      return item;
    },
    editWatchlistItem: async (
      watchlistId: string,
      payload: EditWatchlistPayload,
    ): Promise<WatchlistItem> => {
      const item = await apiFetch<WatchlistItem>(
        `/api/v1/library/watchlist/${encodeURIComponent(watchlistId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      invalidateCaches(item.movie_id);
      return item;
    },
    deleteWatchlistItem: async (watchlistId: string): Promise<void> => {
      await apiFetch<void>(`/api/v1/library/watchlist/${encodeURIComponent(watchlistId)}`, {
        method: "DELETE",
      });
      invalidateCaches();
    },
    bulkEditWatchlist: async (
      payload: BulkEditWatchlistPayload,
    ): Promise<BulkEditWatchlistResponse> => {
      const res = await apiFetch<BulkEditWatchlistResponse>("/api/v1/library/watchlist/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      invalidateCaches();
      return res;
    },
  };
}
