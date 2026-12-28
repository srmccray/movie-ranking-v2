import type { DrilldownKind, WatchFilters, WatchlistFilters, WatchSort } from "../api/client";
import type { StandoutAspectKey, WatchFormatKey } from "../constants";

export function canDrilldownOpenInMovies(
  kind: DrilldownKind | undefined,
  value: string | undefined,
): boolean {
  return (
    kind === "genre" ||
    kind === "tag" ||
    kind === "rating" ||
    kind === "format" ||
    kind === "platform" ||
    kind === "aspect" ||
    kind === "director" ||
    kind === "cast" ||
    (kind === "companion" && value !== "__solo__" && value !== "__crew__") ||
    (kind === "kpi" &&
      (value === "watches" ||
        value === "avg_rating" ||
        value === "rewatches" ||
        value === "favorites"))
  );
}

export function applyDrilldownToWatchFilters(
  filters: WatchFilters,
  kind: DrilldownKind,
  value: string,
): WatchFilters | null {
  if (kind === "genre") {
    return { ...filters, genre_id: Number(value) };
  }
  if (kind === "tag") {
    return { ...filters, tag: value };
  }
  if (kind === "format") {
    return { ...filters, watch_format: value as WatchFormatKey };
  }
  if (kind === "platform") {
    return { ...filters, watch_platform: value };
  }
  if (kind === "aspect") {
    return { ...filters, standout_aspect: value as StandoutAspectKey };
  }
  if (kind === "rating") {
    return { ...filters, rating: Number(value), min_rating: undefined };
  }
  if (kind === "director" || kind === "cast") {
    return { ...filters, q: value };
  }
  if (kind === "companion" && value !== "__solo__" && value !== "__crew__") {
    return { ...filters, watched_with: value };
  }
  if (kind === "kpi" && value === "rewatches") {
    return { ...filters, rewatches_only: true };
  }
  if (kind === "kpi" && value === "favorites") {
    return { ...filters, favorites_only: true };
  }
  return null;
}

export function resolveDrilldownMoviesTarget(
  filters: WatchFilters,
  kind: DrilldownKind,
  value: string,
): { filters: WatchFilters; sort?: WatchSort } | null {
  if (kind === "kpi" && value === "watches") {
    return { filters: {}, sort: "recent" };
  }
  if (kind === "kpi" && value === "avg_rating") {
    return { filters: {}, sort: "rating" };
  }
  if (kind === "kpi" && value === "rewatches") {
    return { filters: { rewatches_only: true } };
  }
  if (kind === "kpi" && value === "favorites") {
    return { filters: { favorites_only: true } };
  }
  const next = applyDrilldownToWatchFilters(filters, kind, value);
  return next ? { filters: next } : null;
}

export function resolveDrilldownWatchlistTarget(
  kind: DrilldownKind | undefined,
  value: string | undefined,
): WatchlistFilters | null {
  if (!kind || !value) return null;
  if (kind === "recommender") {
    return { status: "all", recommended_by: value };
  }
  if (kind === "recommendation") {
    if (value === "__watched__") return { status: "watched" };
    if (value === "__unwatched__") return { status: "unwatched" };
    return { status: "all" };
  }
  return null;
}
