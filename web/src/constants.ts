import type { components } from "./api/schema.generated";

export type NavTabKey = "movies" | "watchlist" | "analytics" | "wrapped";

export const NAV_TABS: ReadonlyArray<{ key: NavTabKey; label: string }> = [
  { key: "movies", label: "Movies" },
  { key: "watchlist", label: "Watchlist" },
  { key: "analytics", label: "Analytics" },
  { key: "wrapped", label: "Wrapped" },
];

export type WatchFormatKey = NonNullable<
  components["schemas"]["EditWatchRequestDTO"]["watch_format"]
>;

export const WATCH_FORMATS: ReadonlyArray<{ value: WatchFormatKey; label: string }> = [
  { value: "theater", label: "Theater" },
  { value: "home", label: "Home" },
  { value: "airplane", label: "Airplane" },
];

export type StandoutAspectKey = NonNullable<
  components["schemas"]["WatchEventDTO"]["standout_aspects"]
>[number];

export const STANDOUT_ASPECTS: ReadonlyArray<{ value: StandoutAspectKey; label: string }> = [
  { value: "direction", label: "Direction" },
  { value: "acting", label: "Acting" },
  { value: "screenplay", label: "Screenplay" },
  { value: "visuals", label: "Visuals" },
  { value: "score", label: "Score" },
  { value: "pacing", label: "Pacing" },
  { value: "ending", label: "Ending" },
  { value: "vibe", label: "Vibe" },
];

export const HOME_STARTER_PLATFORMS = [
  "Netflix",
  "Max",
  "Prime Video",
  "Apple TV+",
  "Hulu",
  "Criterion",
  "Disney+",
  "4K / Blu-ray",
  "VOD / Rental",
] as const;

export const THEATER_STARTER_PLATFORMS = [
  "Standard",
  "IMAX",
  "Dolby Cinema",
  "35mm / 70mm",
  "Alamo / Dine-In",
] as const;

export function standoutAspectLabel(key: string): string {
  return STANDOUT_ASPECTS.find((a) => a.value === key)?.label ?? key;
}

export const WATCH_FEED_PAGE_SIZE = 12;

export function formatRating(rating: number): string {
  return Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
}

export function formatRuntime(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

export function todayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
