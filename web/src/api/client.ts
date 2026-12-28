import type { components, operations } from "./schema.generated";
import { createAnalyticsClient, type AnalyticsDrilldownResponse } from "./analyticsClient";
import { createLibraryClient } from "./libraryClient";
import { createRankingApi } from "./rankingClient";
import { createWatchlistApi } from "./watchlistClient";

export type {
  DuelPair, LeaderboardResponse, NextDuelResponse, RankedMovieItem, RecordDuelPayload, RecordDuelResponse,
} from "./rankingClient";

export type {
  AddWatchlistPayload, BulkEditWatchlistPayload, BulkEditWatchlistResponse, EditWatchlistPayload,
  WatchlistFilters, WatchlistItem, WatchlistPage, WatchlistSort, WatchlistStatus,
} from "./watchlistClient";

export type {
  ActivityDay, AnalyticsDashboardResponse, AnalyticsDrilldownResponse, AnalyticsScope,
  DrilldownKind, WrappedResponse, WrappedScope,
} from "./analyticsClient";

export type MeResponse = components["schemas"]["BFFUserResponse"];
export type MovieSearchResponse = components["schemas"]["MovieSearchResponseDTO"];
export type MovieSearchResult = components["schemas"]["MovieSearchResultDTO"];
export type LibraryEntry = components["schemas"]["LibraryEntryDTO"];
export type WatchTile = components["schemas"]["WatchTileDTO"];
export type WatchFeedPage = components["schemas"]["WatchFeedPageDTO"];
export type MovieDetailResponse = components["schemas"]["MovieDetailResponseDTO"];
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
export type LibraryMutationScope = "watches" | "watchlist" | "vocabulary" | "rankings";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const movieDetailCache = new Map<string, MovieDetailResponse>();
const drilldownCache = new Map<string, AnalyticsDrilldownResponse>();
let vocabularyCache: LibraryVocabulary | null = null;
type SessionExpiredListener = () => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();
type LibraryMutatedListener = (scope: LibraryMutationScope) => void;
const libraryMutatedListeners = new Set<LibraryMutatedListener>();
let refreshInFlight: Promise<boolean> | null = null;

export function onSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

export function onLibraryMutated(listener: LibraryMutatedListener): () => void {
  libraryMutatedListeners.add(listener);
  return () => {
    libraryMutatedListeners.delete(listener);
  };
}

export function emitLibraryMutated(scope: LibraryMutationScope): void {
  for (const listener of libraryMutatedListeners) {
    listener(scope);
  }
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
  invalidateClientCaches();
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

const libraryClient = createLibraryClient({
  apiFetch,
  refreshSessionOnce,
  notifySessionExpired,
  invalidateCaches: invalidateClientCaches,
  emitMutated: emitLibraryMutated,
  movieDetailCache,
  getVocabularyCache: () => vocabularyCache,
  setVocabularyCache: (vocab) => {
    vocabularyCache = vocab;
  },
});

const analyticsClient = createAnalyticsClient({ apiFetch, drilldownCache });

export const api = {
  getMe: () => apiFetch<MeResponse>("/api/v1/auth/me", {}, true),
  logout: async () => {
    invalidateClientCaches();
    return apiFetch<void>("/api/v1/auth/logout", { method: "POST" }, false);
  },
  searchMovies: (q: string, signal?: AbortSignal) =>
    apiFetch<MovieSearchResponse>(`/api/v1/movies/search?q=${encodeURIComponent(q)}`, { signal }),
  ...libraryClient,
  ...analyticsClient,
  ...createRankingApi({ apiFetch }),
  ...createWatchlistApi({
    apiFetch,
    invalidateCaches: (movieId) => {
      invalidateClientCaches(movieId);
      emitLibraryMutated("watchlist");
    },
  }),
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
