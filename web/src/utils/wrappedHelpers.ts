import type { WrappedResponse } from "../api/client";

export type PodiumSlot<T> = {
  movie: T;
  rank: number;
  sourceIndex: number;
  cls: string;
};

export function formatWrappedPeriodLabel(
  report: Pick<WrappedResponse, "scope" | "selected_year">,
): string {
  return report.scope === "all" || report.selected_year === null
    ? "All-Time Wrapped"
    : `${report.selected_year} Wrapped`;
}

export function orderPodiumDisplay<T>(podium: readonly T[]): PodiumSlot<T>[] {
  const topThree = podium.slice(0, 3);
  if (topThree.length === 3) {
    return [
      { movie: topThree[1], rank: 2, sourceIndex: 1, cls: "is-second" },
      { movie: topThree[0], rank: 1, sourceIndex: 0, cls: "is-first" },
      { movie: topThree[2], rank: 3, sourceIndex: 2, cls: "is-third" },
    ];
  }
  return topThree.map((movie, idx) => ({
    movie,
    rank: idx + 1,
    sourceIndex: idx,
    cls: idx === 0 ? "is-first" : "",
  }));
}

export function wrappedShowcaseCountClass(count: number): string {
  if (count <= 2) return "is-count-sm";
  if (count <= 4) return "is-count-md";
  return "is-count-lg";
}

export function parseHotTakeMetric(
  metricLabel: string,
): { userRating: number; tmdbRating: number; delta: number } | null {
  const m = /You\s+(\d+(?:\.\d+)?)\s*★\s*vs\s*TMDB\s+(\d+(?:\.\d+)?)\s*★\s*\(([+-]?\d+(?:\.\d+)?)\)/i.exec(
    metricLabel,
  );
  if (!m) return null;
  const userRating = Number(m[1]);
  const tmdbRating = Number(m[2]);
  const delta = Number(m[3]);
  if (!Number.isFinite(userRating) || !Number.isFinite(tmdbRating) || !Number.isFinite(delta)) {
    return null;
  }
  return { userRating, tmdbRating, delta };
}

export function formatLanguageDisplayName(code: string): string {
  try {
    const dn = new Intl.DisplayNames(["en"], { type: "language" });
    return dn.of(code) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}
