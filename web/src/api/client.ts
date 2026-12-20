import type { components } from "./schema.generated";

export type MeResponse = { owner_id: string; email: string | null };
export type MovieSearchResponse = components["schemas"]["MovieSearchResponseDTO"];
export type MovieSearchResult = components["schemas"]["MovieSearchResultDTO"];
export type LibraryPage = components["schemas"]["LibraryPageDTO"];
export type LibraryEntry = components["schemas"]["LibraryEntryDTO"];
export type WatchEventItem = components["schemas"]["WatchEventDTO"];
export type StatsResponse = components["schemas"]["StatsResponseDTO"];
export type GenreResponse = components["schemas"]["GenreResponseDTO"];
export type RatingDistributionResponse = components["schemas"]["RatingDistributionResponseDTO"];
export type PrimePreviewResponse = components["schemas"]["PrimePreviewResponseDTO"];
export type PrimeCommitResponse = components["schemas"]["PrimeCommitResponseDTO"];
export type PrimeCommitItem = components["schemas"]["PrimeCommitItemDTO"];

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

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
  if (resp.status === 401 && allowRefresh && !path.startsWith("/api/v1/auth/")) {
    const refreshResp = await fetch("/api/v1/auth/refresh", {
      method: "POST",
      headers: { "X-CSRF-Token": readCsrfCookie() },
      credentials: "same-origin",
    });
    if (refreshResp.ok) {
      return apiFetch<T>(path, init, false);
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
  getMe: () => apiFetch<MeResponse>("/api/v1/auth/me", {}, false),
  logout: () => apiFetch<void>("/api/v1/auth/logout", { method: "POST" }, false),
  searchMovies: (q: string) =>
    apiFetch<MovieSearchResponse>(`/api/v1/movies/search?q=${encodeURIComponent(q)}`),
  listLibrary: (page = 1, pageSize = 20, sort: "recent" | "rating" | "title" = "recent") =>
    apiFetch<LibraryPage>(`/api/v1/library?page=${page}&page_size=${pageSize}&sort=${sort}`),
  logWatch: (payload: { tmdb_id: number; rating: number; watched_at?: string }) =>
    apiFetch<LibraryEntry>("/api/v1/library/watches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  editWatch: (watchId: string, payload: { rating?: number; watched_at?: string }) =>
    apiFetch<LibraryEntry>(`/api/v1/library/watches/${watchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteWatch: (watchId: string) =>
    apiFetch<void>(`/api/v1/library/watches/${watchId}`, { method: "DELETE" }),
  deleteEntry: (entryId: string) =>
    apiFetch<void>(`/api/v1/library/${entryId}`, { method: "DELETE" }),
  getStats: () => apiFetch<StatsResponse>("/api/v1/analytics/stats"),
  getGenres: () => apiFetch<GenreResponse>("/api/v1/analytics/genres"),
  getRatings: () => apiFetch<RatingDistributionResponse>("/api/v1/analytics/ratings"),
  previewPrimeCsv: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiFetch<PrimePreviewResponse>("/api/v1/imports/prime/preview", {
      method: "POST",
      body: form,
    });
  },
  commitPrimeImport: (items: PrimeCommitItem[]) =>
    apiFetch<PrimeCommitResponse>("/api/v1/imports/prime/commit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    }),
};
