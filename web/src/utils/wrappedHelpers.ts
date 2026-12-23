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
