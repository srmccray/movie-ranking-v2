import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

function makeDashboardPayload(overrides: Record<string, unknown> = {}) {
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
    activity_end_date: "2026-12-21",
    activity_days: [],
    monthly_pace: [],
    weekday_cadence: [],
    genres: [],
    rating_distribution: [],
    decades: [],
    golden_decade: null,
    critic_calibration: {
      mean_delta: null, compared_count: 0, higher_pct: 0, aligned_pct: 0, lower_pct: 0,
      underrated_gem: null, hot_take: null, consensus_favorite: null,
    },
    top_directors: [], top_cast: [], top_rewatched: [],
    formats: [], runtime_buckets: [], languages: [], top_tags: [],
    companions: {
      solo_watches: 0, crew_watches: 0, solo_pct: 0, crew_pct: 0,
      solo_avg_rating: 0, crew_avg_rating: 0, companions: [],
    },
    budget_scale: { tiers: [], lowest_budget_gem: null, biggest_box_office: null },
    ...overrides,
  };
}

describe("Movie Ranking App", () => {
  beforeEach(() => {
    document.cookie = "csrf_token=csrf_test_123; path=/";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows sign-in CTA when /api/v1/auth/me returns 401", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      mockJsonResponse({ detail: "Missing token" }, 401),
    );
    render(<App />);
    const link = await screen.findByRole("link", { name: /continue with google/i });
    expect(link).toHaveAttribute("href", "/api/v1/auth/login?return_to=/");
  });

  it("renders per-watch tiles with inline edits, logs watch, and renders ActivityHeatmap", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 2,
          items: [
            {
              watch_id: "w_2",
              entry_id: "ent_1",
              movie_id: "mov_1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: "https://image.tmdb.org/t/p/w500/broken.jpg",
              genre_names: ["Science Fiction", "Adventure"],
              runtime_minutes: 166,
              director: "Denis Villeneuve",
              rating: 4,
              watched_at: "2026-12-19T12:00:00Z",
              source: "manual",
              watch_number: 2,
              total_watches: 2,
            },
            {
              watch_id: "w_1",
              entry_id: "ent_1",
              movie_id: "mov_1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction", "Adventure"],
              runtime_minutes: 166,
              director: "Denis Villeneuve",
              rating: 5,
              watched_at: "2025-01-10T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 2,
            },
          ],
        });
      }
      if (url.startsWith("/api/v1/movies/search")) {
        return mockJsonResponse({
          query: "Arrival",
          page: 1,
          results: [
            {
              tmdb_id: 329865,
              title: "Arrival",
              year: 2016,
              poster_url: null,
              genre_ids: [18, 878],
              genre_names: ["Drama", "Science Fiction"],
              runtime_minutes: 116,
              vote_average: 7.6,
              director: "Denis Villeneuve",
              library_entry_id: null,
              current_rating: null,
              watch_count: 0,
            },
          ],
        });
      }
      if (url.endsWith("/api/v1/library/watches") && init?.method === "POST") {
        const headers = new Headers(init.headers);
        expect(headers.get("X-CSRF-Token")).toBe("csrf_test_123");
        return mockJsonResponse({ id: "ent_2" }, 201);
      }
      if (url.includes("/api/v1/library/watches/w_2") && init?.method === "PATCH") {
        return mockJsonResponse({ id: "ent_1" }, 200);
      }
      if (url.startsWith("/api/v1/analytics/dashboard")) {
        return mockJsonResponse(
          makeDashboardPayload({
            hero: {
              total_watches: 2,
              unique_movies: 1,
              total_hours: 5.5,
              average_runtime_minutes: 166,
              average_rating: 4.5,
              rating_mode: 5,
              total_rewatches: 1,
              rewatch_rate: 50.0,
              current_streak_days: 1,
              longest_streak_days: 1,
              favorites_count: 1,
              most_rewatched_movie: null,
            },
            activity_start_date: "2026-12-01",
            activity_end_date: "2026-12-20",
            activity_days: [{ date: "2026-12-19", count: 2 }],
            monthly_pace: [{ month_key: "2026-12", label: "Dec", watches: 2 }],
            weekday_cadence: [{ weekday_index: 5, label: "Sat", watches: 2 }],
            genres: [
              {
                genre_id: 878,
                genre_name: "Science Fiction",
                watch_count: 2,
                average_rating: 4.5,
              },
            ],
            rating_distribution: [1, 2, 3, 4, 5].map((r) => ({
              rating: r,
              count: r >= 4 ? 1 : 0,
              share_pct: r >= 4 ? 50.0 : 0,
            })),
            critic_calibration: {
              mean_delta: 0.25,
              compared_count: 1,
              higher_pct: 0,
              aligned_pct: 100,
              lower_pct: 0,
              underrated_gem: null,
              hot_take: null,
              consensus_favorite: null,
            },
            companions: {
              solo_watches: 2,
              crew_watches: 0,
              solo_pct: 100,
              crew_pct: 0,
              solo_avg_rating: 4.5,
              crew_avg_rating: 0,
              companions: [],
            },
          }),
        );
      }
      return mockJsonResponse({}, 404);
    });

    const user = userEvent.setup();
    render(<App />);

    // Two tiles for Dune: Part Two, Rewatch #2 badge, and no Log Rewatch / History buttons
    expect(await screen.findByText("Rewatch #2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Log Rewatch/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^History$/i })).not.toBeInTheDocument();

    // Broken poster falls back cleanly
    const img = screen.getByAltText("Dune: Part Two poster");
    fireEvent.error(img);
    expect(
      (await screen.findAllByRole("img", { name: /No poster available for Dune: Part Two/i }))
        .length,
    ).toBeGreaterThanOrEqual(1);

    // Inline star edit on first tile
    const cardRadios = screen.getAllByRole("radio", { name: "5 stars" });
    await user.click(cardRadios[0]);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/library/watches/w_2",
        expect.objectContaining({ method: "PATCH" }),
      ),
    );

    // Debounced autocomplete + save (unselected rating gates save, watch_format defaults to home)
    await user.type(screen.getByRole("combobox", { name: /Search movies to add/i }), "Arrival");
    const option = await screen.findByRole("option", { name: /Arrival/i });
    await user.click(option);
    const saveBtn = screen.getByRole("button", { name: /Save Watch/i });
    expect(saveBtn).toBeDisabled();
    const modalRadios = screen
      .getByRole("radiogroup", { name: "Your rating" })
      .querySelectorAll<HTMLElement>('[role="radio"]');
    expect(Array.from(modalRadios).every((el) => el.getAttribute("aria-checked") === "false")).toBe(
      true,
    );
    await user.click(modalRadios[3]);
    expect(saveBtn).toBeEnabled();
    await user.click(saveBtn);
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/library/watches",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"watch_format":"home"'),
        }),
      ),
    );

    // Analytics renders GitHub-style ActivityHeatmap
    await user.click(screen.getAllByRole("button", { name: /Analytics/i })[0]);
    expect(await screen.findByText("2 watches in the last year")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /Rolling year watch activity/i })).toBeInTheDocument();
  });

  it("renders accessible loading spinner while session check is pending", async () => {
    let resolveAuth!: (res: Response) => void;
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/v1/auth/refresh") {
        return mockJsonResponse({ detail: "No refresh" }, 401);
      }
      return new Promise<Response>((resolve) => {
        resolveAuth = resolve;
      });
    });
    render(<App />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Checking your session...");
    resolveAuth(
      new Response(JSON.stringify({ detail: "Missing token" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );
    expect(
      await screen.findByRole("link", { name: /continue with google/i }),
    ).toBeInTheDocument();
  });

  it("renders cohesive loading states for Library and Analytics without orphan skeleton boxes (US-0037)", async () => {
    let resolveWatches!: (res: Response) => void;
    let resolveActivity!: (res: Response) => void;

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return new Promise<Response>((resolve) => {
          resolveWatches = resolve;
        });
      }
      if (url.startsWith("/api/v1/analytics/dashboard")) {
        return new Promise<Response>((resolve) => {
          resolveActivity = resolve;
        });
      }
      return mockJsonResponse({}, 200);
    });

    const user = userEvent.setup();
    const { container } = render(<App />);

    expect(await screen.findByText("Loading your watch library...")).toBeInTheDocument();
    expect(container.querySelectorAll(".skeleton")).toHaveLength(0);

    resolveWatches(
      new Response(JSON.stringify({ page: 1, page_size: 12, total: 0, items: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await user.click(screen.getAllByRole("button", { name: /Analytics/i })[0]);
    expect(await screen.findByText("Loading your viewing analytics...")).toBeInTheDocument();
    expect(container.querySelectorAll(".skeleton")).toHaveLength(0);

    resolveActivity(
      new Response(JSON.stringify(makeDashboardPayload()), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
  });

  it("renders unified top nav bar with compact account menu and Sign Out popover (US-0034)", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
      }
      if (url.endsWith("/api/v1/auth/logout") && init?.method === "POST") {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return mockJsonResponse({}, 404);
    });

    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("heading", { name: "Movie Ranking" });

    // Full raw email is tucked inside the account popover until opened
    expect(screen.queryByText("sam@example.com")).not.toBeInTheDocument();
    const accountTrigger = screen.getByRole("button", { name: /Account menu/i });
    await user.click(accountTrigger);

    expect(screen.getByText("sam@example.com")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByText("sam@example.com")).not.toBeInTheDocument();

    await user.click(accountTrigger);
    await user.click(screen.getByRole("button", { name: /Sign Out/i }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/auth/logout",
        expect.objectContaining({ method: "POST" }),
      ),
    );
  });
});
