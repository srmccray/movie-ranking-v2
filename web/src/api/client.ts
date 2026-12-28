import { WATCH_FEED_PAGE_SIZE } from "../constants";
import type { components, operations } from "./schema.generated";
import { createRankingApi } from "./rankingClient";
import { createWatchlistApi } from "./watchlistClient";

export type {
  DuelPair,
  LeaderboardResponse,
  NextDuelResponse,
  RankedMovieItem,
  RecordDuelPayload,
  RecordDuelResponse,
} from "./rankingClient";

export type {
  AddWatchlistPayload,
  BulkEditWatchlistPayload,
  BulkEditWatchlistResponse,
  EditWatchlistPayload,
  WatchlistFilters,
  WatchlistItem,
  WatchlistPage,
  WatchlistSort,
  WatchlistStatus,
} from "./watchlistClient";

export type MeResponse = components["schemas"]["AuthMeResponseDTO"];
export type MovieSearchResponse = components["schemas"]["MovieSearchResponseDTO"];
export type MovieSearchResult = components["schemas"]["MovieSearchResultDTO"];
export type LibraryEntry = components["schemas"]["LibraryEntryDTO"];
export type WatchTile = components["schemas"]["WatchTileDTO"];
export type WatchFeedPage = components["schemas"]["WatchFeedPageDTO"];
export type MovieDetailResponse = components["schemas"]["MovieDetailResponseDTO"];
export type ActivityDay = components["schemas"]["ActivityDayDTO"];
export type WrappedResponse = components["schemas"]["WrappedResponseDTO"];
export type AnalyticsDashboardResponse = components["schemas"]["DashboardResponseDTO"];
export type DrilldownKind = components["schemas"]["DrilldownResponseDTO"]["kind"];
export type AnalyticsScope = components["schemas"]["DashboardResponseDTO"]["scope"];
export type WrappedScope = NonNullable<
  NonNullable<operations["get_wrapped_api_v1_analytics_wrapped_get"]["parameters"]["query"]>["scope"]
>;
export type AnalyticsDrilldownResponse = components["schemas"]["DrilldownResponseDTO"];
export type VocabularyItem = components["schemas"]["VocabularyItemDTO"];
export type LibraryVocabulary = components["schemas"]["LibraryVocabularyDTO"];
export type VocabularyKind = components["schemas"]["VocabularyRenameRequestDTO"]["kind"];
export type VocabularyRenamePayload = components["schemas"]["VocabularyRenameRequestDTO"];
export type VocabularyDeletePayload = components["schemas"]["VocabularyDeleteRequestDTO"];
export type VocabularyMutationResponse = components["schemas"]["VocabularyMutationResponseDTO"];
export type BulkEditWatchesPayload = components["schemas"]["BulkEditWatchesRequestDTO"];
export type BulkEditWatchesResponse = components["schemas"]["BulkEditWatchesResponseDTO"];

type ListWatchesQuery = NonNullable<
  operations["list_watches_feed_api_v1_library_watches_get"]["parameters"]["query"]
>;
export type WatchSort = NonNullable<ListWatchesQuery["sort"]>;
type RawWatchFilters = Omit<ListWatchesQuery, "page" | "page_size" | "sort">;
export type WatchFilters = {
  [K in keyof RawWatchFilters]?: Exclude<RawWatchFilters[K], null>;
};

type RawLogWatchRequest = components["schemas"]["LogWatchRequestDTO"];
export type LogWatchPayload = Omit<RawLogWatchRequest, "would_not_rewatch" | "has_exact_date"> & {
  would_not_rewatch?: RawLogWatchRequest["would_not_rewatch"];
  has_exact_date?: RawLogWatchRequest["has_exact_date"];
};
export type EditWatchPayload = components["schemas"]["EditWatchRequestDTO"];

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const movieDetailCache = new Map<string, MovieDetailResponse>();
const drilldownCache = new Map<string, AnalyticsDrilldownResponse>();
let vocabularyCache: LibraryVocabulary | null = null;
type SessionExpiredListener = () => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();
let refreshInFlight: Promise<boolean> | null = null;

export function onSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function invalidateClientCaches(movieId?: string): void {
  if (movieId) {
    movieDetailCache.delete(movieId);
  } else {
    movieDetailCache.clear();
  }
  drilldownCache.clear();
  vocabularyCache = null;
}

function notifySessionExpired(): void {
  movieDetailCache.clear();
  drilldownCache.clear();
  vocabularyCache = null;
  for (const listener of sessionExpiredListeners) {
    listener();
  }
}

async function refreshSessionOnce(): Promise<boolean> {
  if (refreshInFlight) {
    return refreshInFlight;
  }
  refreshInFlight = (async () => {
    try {
      const refreshResp = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        headers: { "X-CSRF-Token": readCsrfCookie() },
        credentials: "same-origin",
      });
      return refreshResp.ok;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export function readCsrfCookie(): string {
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  allowRefresh = true,
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (UNSAFE_METHODS.has(method)) {
    const csrf = readCsrfCookie();
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }
  const resp = await fetch(path, { ...init, headers, credentials: "same-origin" });
  const isAuthControlPath =
    path === "/api/v1/auth/refresh" ||
    path === "/api/v1/auth/logout" ||
    path.startsWith("/api/v1/auth/login") ||
    path.startsWith("/api/v1/auth/callback");
  const isMeBoot = path === "/api/v1/auth/me";
  const hasCsrf = Boolean(readCsrfCookie());
  if (resp.status === 401 && allowRefresh && !isAuthControlPath) {
    if (!isMeBoot || hasCsrf) {
      const refreshed = await refreshSessionOnce();
      if (refreshed) {
        return apiFetch<T>(path, init, false);
      }
      if (!isMeBoot) {
        notifySessionExpired();
      }
    }
  }
  if (!resp.ok) {
    let detail = `Request failed (${resp.status})`;
    try {
      const problem = (await resp.json()) as { detail?: string };
      if (problem.detail) detail = problem.detail;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(detail);
  }
  if (resp.status === 204) {
    return undefined as T;
  }
  return (await resp.json()) as T;
}

export const api = {
  getMe: () => apiFetch<MeResponse>("/api/v1/auth/me", {}, true),
  logout: async () => {
    movieDetailCache.clear();
    drilldownCache.clear();
    vocabularyCache = null;
    return apiFetch<void>("/api/v1/auth/logout", { method: "POST" }, false);
  },
  searchMovies: (q: string, signal?: AbortSignal) =>
    apiFetch<MovieSearchResponse>(`/api/v1/movies/search?q=${encodeURIComponent(q)}`, { signal }),
  listWatches: (
    page = 1,
    pageSize = WATCH_FEED_PAGE_SIZE,
    sort: WatchSort = "recent",
    signal?: AbortSignal,
    filters?: WatchFilters,
  ) => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
      sort,
    });
    if (filters?.q?.trim()) params.set("q", filters.q.trim());
    if (filters?.rating !== undefined) params.set("rating", String(filters.rating));
    if (filters?.min_rating !== undefined) params.set("min_rating", String(filters.min_rating));
    if (filters?.genre_id !== undefined) params.set("genre_id", String(filters.genre_id));
    if (filters?.rewatches_only) params.set("rewatches_only", "true");
    if (filters?.favorites_only) params.set("favorites_only", "true");
    if (filters?.tag?.trim()) params.set("tag", filters.tag.trim());
    if (filters?.watched_with?.trim()) params.set("watched_with", filters.watched_with.trim());
    if (filters?.watch_format) params.set("watch_format", filters.watch_format);
    if (filters?.watch_platform?.trim()) params.set("watch_platform", filters.watch_platform.trim());
    if (filters?.standout_aspect) params.set("standout_aspect", filters.standout_aspect);
    if (filters?.has_exact_date !== undefined) {
      params.set("has_exact_date", String(filters.has_exact_date));
    }
    if (filters?.missing) params.set("missing", filters.missing);
    if (filters?.exclude_would_not_rewatch) params.set("exclude_would_not_rewatch", "true");
    return apiFetch<WatchFeedPage>(`/api/v1/library/watches?${params.toString()}`, { signal });
  },
  pickRewatch: (minRating = 4) =>
    apiFetch<LibraryEntry>(`/api/v1/library/rewatch-pick?min_rating=${minRating}`),
  getMovieDetail: async (movieId: string, forceRefresh = false): Promise<MovieDetailResponse> => {
    if (!forceRefresh) {
      const cached = movieDetailCache.get(movieId);
      if (cached) return cached;
    }
    const detail = await apiFetch<MovieDetailResponse>(
      `/api/v1/library/movies/${encodeURIComponent(movieId)}`,
    );
    movieDetailCache.set(movieId, detail);
    return detail;
  },
  logWatch: async (payload: LogWatchPayload) => {
    const entry = await apiFetch<LibraryEntry>("/api/v1/library/watches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    movieDetailCache.delete(entry.movie_id);
    drilldownCache.clear();
    vocabularyCache = null;
    return entry;
  },
  editWatch: async (watchId: string, payload: EditWatchPayload) => {
    const entry = await apiFetch<LibraryEntry>(`/api/v1/library/watches/${watchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    movieDetailCache.delete(entry.movie_id);
    drilldownCache.clear();
    vocabularyCache = null;
    return entry;
  },
  bulkEditWatches: async (payload: BulkEditWatchesPayload): Promise<BulkEditWatchesResponse> => {
    const res = await apiFetch<BulkEditWatchesResponse>("/api/v1/library/watches/bulk", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    for (const entry of res.entries) {
      movieDetailCache.delete(entry.movie_id);
    }
    drilldownCache.clear();
    vocabularyCache = null;
    return res;
  },
  deleteWatch: async (watchId: string) => {
    await apiFetch<void>(`/api/v1/library/watches/${watchId}`, { method: "DELETE" });
    movieDetailCache.clear();
    drilldownCache.clear();
    vocabularyCache = null;
  },
  clearVocabularyCache: () => {
    vocabularyCache = null;
  },
  getVocabulary: async (forceRefresh = false): Promise<LibraryVocabulary> => {
    if (!forceRefresh && vocabularyCache) {
      return vocabularyCache;
    }
    const vocab = await apiFetch<LibraryVocabulary>("/api/v1/library/vocabulary");
    vocabularyCache = vocab;
    return vocab;
  },
  renameVocabulary: async (payload: VocabularyRenamePayload): Promise<VocabularyMutationResponse> => {
    const res = await apiFetch<VocabularyMutationResponse>("/api/v1/library/vocabulary/rename", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    invalidateClientCaches();
    vocabularyCache = res.vocabulary;
    return res;
  },
  deleteVocabulary: async (payload: VocabularyDeletePayload): Promise<VocabularyMutationResponse> => {
    const res = await apiFetch<VocabularyMutationResponse>("/api/v1/library/vocabulary/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    invalidateClientCaches();
    vocabularyCache = res.vocabulary;
    return res;
  },
  getAnalyticsDashboard: (params?: {
    scope?: AnalyticsScope;
    year?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.scope) query.set("scope", params.scope);
    if (params?.year !== undefined) query.set("year", String(params.year));
    const qs = query.toString();
    return apiFetch<AnalyticsDashboardResponse>(`/api/v1/analytics/dashboard${qs ? `?${qs}` : ""}`);
  },
  getAnalyticsDrilldown: async (params: {
    kind: DrilldownKind;
    value: string;
    scope?: AnalyticsScope;
    year?: number;
  }): Promise<AnalyticsDrilldownResponse> => {
    const query = new URLSearchParams({
      kind: params.kind,
      value: params.value,
      scope: params.scope ?? "all",
    });
    if (params.year !== undefined) query.set("year", String(params.year));
    const key = query.toString();
    const cached = drilldownCache.get(key);
    if (cached) return cached;
    const data = await apiFetch<AnalyticsDrilldownResponse>(`/api/v1/analytics/drilldown?${key}`);
    drilldownCache.set(key, data);
    return data;
  },
  getWrapped: (params?: { year?: number; scope?: WrappedScope }) => {
    const query = new URLSearchParams();
    if (params?.year !== undefined) query.set("year", String(params.year));
    if (params?.scope) query.set("scope", params.scope);
    const qs = query.toString();
    return apiFetch<WrappedResponse>(`/api/v1/analytics/wrapped${qs ? `?${qs}` : ""}`);
  },
  exportVault: async (
    format: "json" | "csv",
    allowRefresh = true,
  ): Promise<{ filename: string; blob: Blob }> => {
    const url = `/api/v1/library/export?format=${format}`;
    const resp = await fetch(url, { credentials: "same-origin" });
    if (resp.status === 401 && allowRefresh) {
      const refreshed = await refreshSessionOnce();
      if (refreshed) {
        return api.exportVault(format, false);
      }
      notifySessionExpired();
    }
    if (!resp.ok) {
      let detail = `Export failed (${resp.status})`;
      try {
        const problem = (await resp.json()) as { detail?: string };
        if (problem.detail) detail = problem.detail;
      } catch {
        // ignore non-JSON body
      }
      throw new Error(detail);
    }
    const cd = resp.headers.get("Content-Disposition") ?? "";
    const match = cd.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] ?? `movie-ranking-vault.${format}`;
    const blob = await resp.blob();
    return { filename, blob };
  },
  ...createRankingApi({ apiFetch }),
  ...createWatchlistApi({ apiFetch, invalidateCaches: invalidateClientCaches }),
};

export function triggerBlobDownload(filename: string, blob: Blob): void {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
