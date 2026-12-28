import type { components } from "./schema.generated";

export type RankedMovieItem = components["schemas"]["RankedMovieItemDTO"];
export type LeaderboardResponse = components["schemas"]["LeaderboardResponseDTO"];
export type DuelPair = components["schemas"]["DuelPairDTO"];
export type NextDuelResponse = components["schemas"]["NextDuelResponseDTO"];
export type RecordDuelPayload = components["schemas"]["RecordDuelRequestDTO"];
export type RecordDuelResponse = components["schemas"]["RecordDuelResponseDTO"];

export type RankingRequestDeps = {
  apiFetch: <T>(path: string, init?: RequestInit, allowRefresh?: boolean) => Promise<T>;
};

export function createRankingApi({ apiFetch }: RankingRequestDeps) {
  return {
    getRankings: (params?: { year?: number; genre_id?: number }) => {
      const query = new URLSearchParams();
      if (params?.year !== undefined) query.set("year", String(params.year));
      if (params?.genre_id !== undefined) query.set("genre_id", String(params.genre_id));
      const qs = query.toString();
      return apiFetch<LeaderboardResponse>(`/api/v1/library/rankings${qs ? `?${qs}` : ""}`);
    },
    seedRankings: () =>
      apiFetch<LeaderboardResponse>("/api/v1/library/rankings/seed", { method: "POST" }),
    getNextDuel: (excludePairs: readonly string[] = []) => {
      const query = new URLSearchParams();
      for (const token of excludePairs) {
        query.append("exclude", token);
      }
      const qs = query.toString();
      return apiFetch<NextDuelResponse>(`/api/v1/library/rankings/next-duel${qs ? `?${qs}` : ""}`);
    },
    recordDuel: (payload: RecordDuelPayload) =>
      apiFetch<RecordDuelResponse>("/api/v1/library/rankings/duels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
    reorderRanking: (movieId: string, newPosition: number) =>
      apiFetch<LeaderboardResponse>(`/api/v1/library/rankings/${encodeURIComponent(movieId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_position: newPosition }),
      }),
  };
}
