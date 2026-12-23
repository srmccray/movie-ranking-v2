import type { components } from "./schema.generated";

export type MeResponse = { owner_id: string; email: string | null };
export type MovieSearchResponse = components["schemas"]["MovieSearchResponseDTO"];
export type MovieSearchResult = components["schemas"]["MovieSearchResultDTO"];
export type LibraryPage = components["schemas"]["LibraryPageDTO"];
export type LibraryEntry = components["schemas"]["LibraryEntryDTO"];
export type WatchTile = components["schemas"]["WatchTileDTO"];
export type WatchFeedPage = components["schemas"]["WatchFeedPageDTO"];
export type WatchEventItem = components["schemas"]["WatchEventDTO"];
export type MovieDetailResponse = components["schemas"]["MovieDetailResponseDTO"];
export type StatsResponse = components["schemas"]["StatsResponseDTO"];
export type ActivityResponse = components["schemas"]["ActivityResponseDTO"];
export type ActivityDay = components["schemas"]["ActivityDayDTO"];
export type GenreResponse = components["schemas"]["GenreResponseDTO"];
export type RatingDistributionResponse = components["schemas"]["RatingDistributionResponseDTO"];
export type WrappedResponse = components["schemas"]["WrappedResponseDTO"];
export type AnalyticsDashboardResponse = components["schemas"]["DashboardResponseDTO"];
export type DrilldownKind =
  | "genre"
  | "director"
  | "cast"
  | "decade"
  | "tag"
  | "day"
  | "rating"
  | "month"
  | "weekday"
  | "format"
  | "runtime"
  | "language"
  | "companion"
  | "budget_tier";
export type AnalyticsDrilldownResponse = components["schemas"]["DrilldownResponseDTO"];
export type VocabularyItem = components["schemas"]["VocabularyItemDTO"];
export type LibraryVocabulary = components["schemas"]["LibraryVocabularyDTO"];
export type BulkEditWatchesPayload = components["schemas"]["BulkEditWatchesRequestDTO"];
export type BulkEditWatchesResponse = components["schemas"]["BulkEditWatchesResponseDTO"];
export type WatchFilters = {
  q?: string;
  rating?: number;
  min_rating?: number;
  genre_id?: number;
  rewatches_only?: boolean;
  favorites_only?: boolean;
  tag?: string;
  watched_with?: string;
  watch_format?: "theater" | "home" | "airplane";
  exclude_would_not_rewatch?: boolean;
};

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
    pageSize = 20,
    sort: "recent" | "oldest" | "rating" | "title" | "year" = "recent",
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
    if (filters?.exclude_would_not_rewatch) params.set("exclude_would_not_rewatch", "true");
    return apiFetch<WatchFeedPage>(`/api/v1/library/watches?${params.toString()}`, { signal });
  },
  pickRewatch: (minRating = 4) =>
    apiFetch<LibraryEntry>(`/api/v1/library/rewatch-pick?min_rating=${minRating}`),
  clearMovieDetailCache: (movieId?: string) => {
    if (movieId) {
      movieDetailCache.delete(movieId);
    } else {
      movieDetailCache.clear();
    }
  },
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
  logWatch: async (payload: {
    tmdb_id: number;
    rating: number;
    watched_at?: string;
    notes?: string | null;
    would_not_rewatch?: boolean;
    watch_format?: string | null;
    watched_with?: string[];
    is_favorite?: boolean;
    tags?: string[];
  }) => {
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
  editWatch: async (
    watchId: string,
    payload: {
      rating?: number;
      watched_at?: string;
      notes?: string | null;
      would_not_rewatch?: boolean;
      watch_format?: string | null;
      watched_with?: string[];
      is_favorite?: boolean;
      tags?: string[];
    },
  ) => {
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
  getStats: () => apiFetch<StatsResponse>("/api/v1/analytics/stats"),
  getActivity: () => apiFetch<ActivityResponse>("/api/v1/analytics/activity"),
  getGenres: () => apiFetch<GenreResponse>("/api/v1/analytics/genres"),
  getRatings: () => apiFetch<RatingDistributionResponse>("/api/v1/analytics/ratings"),
  getAnalyticsDashboard: (params?: {
    scope?: "all" | "rolling_12m" | "year";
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
    scope?: "all" | "rolling_12m" | "year";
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
  getWrapped: (params?: { year?: number; scope?: "year" | "all" }) => {
    const query = new URLSearchParams();
    if (params?.year !== undefined) query.set("year", String(params.year));
    if (params?.scope) query.set("scope", params.scope);
    const qs = query.toString();
    return apiFetch<WrappedResponse>(`/api/v1/analytics/wrapped${qs ? `?${qs}` : ""}`);
  },
};
