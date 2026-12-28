import { vi } from "vitest";
import type {
  AnalyticsDashboardResponse,
  MovieDetailResponse,
  WatchlistItem,
  WatchTile,
  WrappedResponse,
} from "../api/client";

export function mockJsonResponse(data: unknown, status = 200): Promise<Response> {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

export function setTestCsrfCookie(token = "csrf_test_123"): void {
  document.cookie = `csrf_token=${token}; path=/`;
}

export function clearTestCookies(): void {
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim();
    if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

export function installLocalStorageMock(): Record<string, string> {
  const store: Record<string, string> = {};
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => {
        store[k] = String(v);
      },
      removeItem: (k: string) => {
        delete store[k];
      },
      clear: () => {
        for (const key of Object.keys(store)) delete store[key];
      },
    },
  });
  return store;
}

export function installMatchMediaMock(initialDark = true) {
  let darkMatches = initialDark;
  let listeners: Array<() => void> = [];
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    get matches() {
      return query.includes("dark") ? darkMatches : !darkMatches;
    },
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: (_evt: string, fn: EventListenerOrEventListenerObject) => {
      if (typeof fn === "function") listeners.push(fn as () => void);
    },
    removeEventListener: (_evt: string, fn: EventListenerOrEventListenerObject) => {
      listeners = listeners.filter((f) => f !== fn);
    },
    dispatchEvent: vi.fn(),
  }));
  return {
    setDark(next: boolean) {
      darkMatches = next;
      listeners.forEach((fn) => fn());
    },
  };
}

export function makeWatchTile(overrides: Partial<WatchTile> = {}): WatchTile {
  return {
    watch_id: "w_1",
    entry_id: "ent_1",
    movie_id: "mov_1",
    tmdb_id: 693134,
    title: "Dune: Part Two",
    year: 2024,
    poster_url: null,
    genre_names: ["Science Fiction"],
    runtime_minutes: 166,
    director: "Denis Villeneuve",
    rating: 5,
    watched_at: "2026-12-01T12:00:00Z",
    source: "manual",
    watch_number: 1,
    total_watches: 1,
    notes: null,
    would_not_rewatch: false,
    watch_format: null,
    watch_platform: null,
    standout_aspects: [],
    has_exact_date: true,
    watched_with: [],
    is_favorite: false,
    tags: [],
    recommended_by: [],
    ...overrides,
  };
}

export function makeMovieDetail(
  overrides: Partial<MovieDetailResponse> = {},
): MovieDetailResponse {
  return {
    movie_id: "m1",
    entry_id: "ent_1",
    tmdb_id: 693134,
    title: "Dune: Part Two",
    year: 2024,
    release_date: "2024-03-01",
    poster_url: null,
    backdrop_url: null,
    tagline: "Long live the fighters.",
    overview: "Paul Atreides unites with the Fremen.",
    genre_names: ["Science Fiction"],
    runtime_minutes: 166,
    director: "Denis Villeneuve",
    top_cast: ["Zendaya"],
    vote_average: 8.2,
    vote_count: 5000,
    budget: 190_000_000,
    revenue: 711_000_000,
    imdb_id: "tt15239678",
    imdb_url: "https://www.imdb.com/title/tt15239678/",
    original_language: "en",
    current_rating: 5,
    watch_count: 2,
    first_watched_at: "2026-11-01T12:00:00Z",
    last_watched_at: "2026-12-01T12:00:00Z",
    is_favorite: true,
    tags: ["sci-fi"],
    watches: [],
    ...overrides,
  };
}

export function makeDashboardPayload(
  overrides: Partial<AnalyticsDashboardResponse> = {},
): AnalyticsDashboardResponse {
  return {
    scope: "all",
    selected_year: null,
    available_years: [2026],
    hero: {
      total_watches: 0,
      unique_movies: 0,
      total_hours: 0,
      average_runtime_minutes: 0,
      average_rating: 0,
      rating_mode: null,
      total_rewatches: 0,
      rewatch_rate: 0,
      current_streak_days: 0,
      longest_streak_days: 0,
      favorites_count: 0,
      most_rewatched_movie: null,
    },
    activity_start_date: "2026-01-01",
    activity_end_date: "2026-12-31",
    activity_days: [],
    monthly_pace: [],
    weekday_cadence: [],
    genres: [],
    rating_distribution: [],
    decades: [],
    golden_decade: null,
    critic_calibration: {
      mean_delta: null,
      compared_count: 0,
      higher_pct: 0,
      aligned_pct: 0,
      lower_pct: 0,
      underrated_gem: null,
      hot_take: null,
      consensus_favorite: null,
    },
    top_directors: [],
    top_cast: [],
    top_rewatched: [],
    formats: [],
    runtime_buckets: [],
    languages: [],
    top_tags: [],
    companions: {
      solo_watches: 0,
      crew_watches: 0,
      solo_pct: 0,
      crew_pct: 0,
      solo_avg_rating: 0,
      crew_avg_rating: 0,
      companions: [],
    },
    budget_scale: { tiers: [], lowest_budget_gem: null, biggest_box_office: null },
    platforms: [],
    standout_aspects: [],
    recommendations: {
      total_recommended: 0,
      watched_count: 0,
      unwatched_count: 0,
      watched_pct: 0,
      unwatched_pct: 0,
      watched_avg_rating: null,
      recommenders: [],
    },
    ...overrides,
  };
}

export function makeWrappedPayload(
  overrides: Partial<WrappedResponse> = {},
): WrappedResponse {
  return {
    selected_year: 2026,
    scope: "year",
    available_years: [2026],
    total_watches: 1,
    unique_movies: 1,
    total_rewatches: 0,
    total_runtime_minutes: 166,
    total_hours: 2.8,
    average_rating: 5,
    longest_streak_days: 1,
    peak_month: null,
    genres: [],
    archetype: { title: "Cinema Explorer", tagline: "Curious taste." },
    top_directors: [],
    top_cast: [],
    era_span: null,
    biggest_blockbuster: null,
    hidden_gem: null,
    format_breakdown: [],
    podium: [],
    slides_available: ["opening", "podium"],
    first_watch: null,
    latest_watch: null,
    opening_posters: [],
    top_genre_posters: [],
    rhythm: null,
    hits: null,
    duds: null,
    hot_takes: null,
    crew: null,
    world_passport: null,
    ...overrides,
  };
}

export function createMockApiFetch(
  customHandler?: (url: string, init?: RequestInit) => Promise<Response> | null,
  defaults: { watches?: WatchTile[]; dashboard?: Partial<AnalyticsDashboardResponse> } = {},
) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input.toString();
    const handled = customHandler?.(url, init);
    if (handled) return handled;
    if (url.endsWith("/api/v1/auth/me")) {
      return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
    }
    if (url.startsWith("/api/v1/library/watches?") && (!init?.method || init.method === "GET")) {
      const items = defaults.watches ?? [];
      return mockJsonResponse({ page: 1, page_size: 12, total: items.length, items });
    }
    if (url === "/api/v1/library/vocabulary") {
      return mockJsonResponse({ tags: [], watched_with: [] });
    }
    if (url.startsWith("/api/v1/analytics/dashboard")) {
      return mockJsonResponse(makeDashboardPayload(defaults.dashboard));
    }
    if (url.endsWith("/api/v1/auth/logout") && init?.method === "POST") {
      return new Response(null, { status: 204 });
    }
    return mockJsonResponse({ detail: "Not found" }, 404);
  });
}

export function makeWatchlistItem(overrides: Partial<WatchlistItem> = {}): WatchlistItem {
  return {
    id: "wl_1",
    movie_id: "mov_1",
    tmdb_id: 693134,
    title: "Dune: Part Two",
    year: 2024,
    poster_url: null,
    genre_names: ["Science Fiction"],
    runtime_minutes: 166,
    director: "Denis Villeneuve",
    top_cast: ["Timothée Chalamet", "Zendaya"],
    overview: "Paul Atreides unites with the Fremen.",
    vote_average: 8.2,
    vote_count: 5000,
    recommended_at: "2026-12-20T12:00:00Z",
    recommended_by: ["Alice"],
    tags: ["sci-fi"],
    notes: "Must watch in IMAX",
    is_watched: false,
    library_entry_id: null,
    current_rating: null,
    watch_count: 0,
    first_watched_at: null,
    last_watched_at: null,
    is_favorite: false,
    ...overrides,
  };
}
