import { useCallback, useEffect, useState } from "react";
import type { WatchTile } from "../api/client";

export type BackdropPreference =
  | "genre_aura"
  | "latest_poster"
  | "poster_mosaic"
  | "velvet_cinema"
  | "minimal";

export type GenreMood =
  | "horror_thriller"
  | "scifi_action"
  | "drama_romance"
  | "comedy_adventure"
  | "mystery_crime"
  | "minimal";

export type BackdropSnapshot = {
  genreMood: GenreMood;
  latestPosterUrl: string | null;
  mosaicPosterUrls: string[];
};

export const BACKDROP_STORAGE_KEY = "mr_backdrop";
export const BACKDROP_SNAPSHOT_KEY = "mr_backdrop_snapshot";

export const BACKDROP_OPTIONS: ReadonlyArray<{
  key: BackdropPreference;
  label: string;
  swatch: string;
}> = [
  { key: "genre_aura", label: "Genre Aura", swatch: "#9333ea" },
  { key: "latest_poster", label: "Latest Watch", swatch: "#f59e0b" },
  { key: "poster_mosaic", label: "Poster Mosaic", swatch: "#38bdf8" },
  { key: "velvet_cinema", label: "Velvet Cinema", swatch: "#b91c1c" },
  { key: "minimal", label: "Obsidian Minimal", swatch: "#64748b" },
];

const EMPTY_SNAPSHOT: BackdropSnapshot = {
  genreMood: "minimal",
  latestPosterUrl: null,
  mosaicPosterUrls: [],
};

const VALID_BACKDROPS = new Set<BackdropPreference>(BACKDROP_OPTIONS.map((o) => o.key));

function genreToMood(genreName: string): GenreMood | null {
  const g = genreName.toLowerCase();
  if (g.includes("horror") || g.includes("thriller")) return "horror_thriller";
  if (g.includes("science fiction") || g.includes("action") || g.includes("war")) {
    return "scifi_action";
  }
  if (g.includes("drama") || g.includes("romance") || g.includes("music")) {
    return "drama_romance";
  }
  if (g.includes("comedy") || g.includes("adventure") || g.includes("animation") || g.includes("family")) {
    return "comedy_adventure";
  }
  if (g.includes("mystery") || g.includes("crime") || g.includes("history") || g.includes("documentary")) {
    return "mystery_crime";
  }
  return null;
}

export function resolveGenreMood(items: readonly WatchTile[]): GenreMood {
  const counts = new Map<GenreMood, number>();
  for (const item of items) {
    for (const g of item.genre_names ?? []) {
      const mood = genreToMood(g);
      if (mood) counts.set(mood, (counts.get(mood) ?? 0) + 1);
    }
  }
  let best: GenreMood = "minimal";
  let bestCount = 0;
  for (const [mood, count] of counts.entries()) {
    if (count > bestCount) {
      best = mood;
      bestCount = count;
    }
  }
  return best;
}

function readStoredBackdrop(): BackdropPreference {
  try {
    const raw = window.localStorage.getItem(BACKDROP_STORAGE_KEY) as BackdropPreference | null;
    if (raw && VALID_BACKDROPS.has(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return "genre_aura";
}

function readStoredSnapshot(): BackdropSnapshot {
  try {
    const raw = window.localStorage.getItem(BACKDROP_SNAPSHOT_KEY);
    if (!raw) return EMPTY_SNAPSHOT;
    const parsed = JSON.parse(raw) as Partial<BackdropSnapshot>;
    return {
      genreMood: parsed.genreMood ?? "minimal",
      latestPosterUrl: parsed.latestPosterUrl ?? null,
      mosaicPosterUrls: Array.isArray(parsed.mosaicPosterUrls) ? parsed.mosaicPosterUrls : [],
    };
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

export function initBackdropBeforeRender(): BackdropPreference {
  const pref = readStoredBackdrop();
  const snap = readStoredSnapshot();
  if (typeof document !== "undefined") {
    document.documentElement.dataset.backdrop = pref;
    document.documentElement.dataset.genreMood = snap.genreMood;
  }
  return pref;
}

export function useBackdropTheme(
  feedItems: readonly WatchTile[] | null,
  hasActiveFilters: boolean,
) {
  const [backdrop, setBackdropState] = useState<BackdropPreference>(() => initBackdropBeforeRender());
  const [snapshot, setSnapshot] = useState<BackdropSnapshot>(() => readStoredSnapshot());

  const setBackdrop = useCallback((next: BackdropPreference) => {
    setBackdropState(next);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.backdrop = next;
    }
    try {
      window.localStorage.setItem(BACKDROP_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (hasActiveFilters || !feedItems || feedItems.length === 0) return;
    const genreMood = resolveGenreMood(feedItems);
    const seenPosters = new Set<string>();
    const mosaicPosterUrls: string[] = [];
    for (const item of feedItems) {
      if (item.poster_url && !seenPosters.has(item.poster_url)) {
        seenPosters.add(item.poster_url);
        mosaicPosterUrls.push(item.poster_url);
        if (mosaicPosterUrls.length >= 16) break;
      }
    }
    const latestPosterUrl = feedItems.find((i) => Boolean(i.poster_url))?.poster_url ?? null;
    const nextSnap: BackdropSnapshot = { genreMood, latestPosterUrl, mosaicPosterUrls };
    setSnapshot(nextSnap);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.genreMood = genreMood;
    }
    try {
      window.localStorage.setItem(BACKDROP_SNAPSHOT_KEY, JSON.stringify(nextSnap));
    } catch {
      // ignore storage errors
    }
  }, [feedItems, hasActiveFilters]);

  const clearBackdropSnapshot = useCallback(() => {
    setSnapshot(EMPTY_SNAPSHOT);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.genreMood = "minimal";
    }
    try {
      window.localStorage.removeItem(BACKDROP_SNAPSHOT_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  return { backdrop, setBackdrop, snapshot, clearBackdropSnapshot };
}
