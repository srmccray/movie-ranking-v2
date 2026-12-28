import { WATCH_FEED_PAGE_SIZE } from "../constants";
import type {
  BulkEditWatchesPayload,
  BulkEditWatchesResponse,
  EditWatchPayload,
  LibraryEntry,
  LibraryMutationScope,
  LibraryVocabulary,
  LogWatchPayload,
  MovieDetailResponse,
  VocabularyDeletePayload,
  VocabularyMutationResponse,
  VocabularyRenamePayload,
  WatchFeedPage,
  WatchFilters,
  WatchSort,
} from "./client";

export interface LibraryClientDeps {
  apiFetch: <T>(path: string, init?: RequestInit, allowRefresh?: boolean) => Promise<T>;
  refreshSessionOnce: () => Promise<boolean>;
  notifySessionExpired: () => void;
  invalidateCaches: (movieId?: string) => void;
  emitMutated: (scope: LibraryMutationScope) => void;
  movieDetailCache: Map<string, MovieDetailResponse>;
  getVocabularyCache: () => LibraryVocabulary | null;
  setVocabularyCache: (vocab: LibraryVocabulary | null) => void;
}

export function createLibraryClient(deps: LibraryClientDeps) {
  const {
    apiFetch,
    refreshSessionOnce,
    notifySessionExpired,
    invalidateCaches,
    emitMutated,
    movieDetailCache,
    getVocabularyCache,
    setVocabularyCache,
  } = deps;

  const exportVault = async (
    format: "json" | "csv",
    allowRefresh = true,
  ): Promise<{ filename: string; blob: Blob }> => {
    const url = `/api/v1/library/export?format=${format}`;
    const resp = await fetch(url, { credentials: "same-origin" });
    if (resp.status === 401 && allowRefresh) {
      const refreshed = await refreshSessionOnce();
      if (refreshed) {
        return exportVault(format, false);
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
  };

  return {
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
      invalidateCaches(entry.movie_id);
      emitMutated("watches");
      emitMutated("watchlist");
      return entry;
    },
    editWatch: async (watchId: string, payload: EditWatchPayload) => {
      const entry = await apiFetch<LibraryEntry>(`/api/v1/library/watches/${watchId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      invalidateCaches(entry.movie_id);
      emitMutated("watches");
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
      invalidateCaches();
      emitMutated("watches");
      return res;
    },
    deleteWatch: async (watchId: string) => {
      await apiFetch<void>(`/api/v1/library/watches/${watchId}`, { method: "DELETE" });
      invalidateCaches();
      emitMutated("watches");
    },
    clearVocabularyCache: () => {
      setVocabularyCache(null);
    },
    getVocabulary: async (forceRefresh = false): Promise<LibraryVocabulary> => {
      const cached = getVocabularyCache();
      if (!forceRefresh && cached) {
        return cached;
      }
      const vocab = await apiFetch<LibraryVocabulary>("/api/v1/library/vocabulary");
      setVocabularyCache(vocab);
      return vocab;
    },
    renameVocabulary: async (payload: VocabularyRenamePayload): Promise<VocabularyMutationResponse> => {
      const res = await apiFetch<VocabularyMutationResponse>("/api/v1/library/vocabulary/rename", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      invalidateCaches();
      setVocabularyCache(res.vocabulary);
      emitMutated("vocabulary");
      return res;
    },
    deleteVocabulary: async (payload: VocabularyDeletePayload): Promise<VocabularyMutationResponse> => {
      const res = await apiFetch<VocabularyMutationResponse>("/api/v1/library/vocabulary/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      invalidateCaches();
      setVocabularyCache(res.vocabulary);
      emitMutated("vocabulary");
      return res;
    },
    exportVault,
  };
}
