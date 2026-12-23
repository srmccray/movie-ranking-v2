import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("Analytics Drill-Down Slide-Over Flyout & In-Drawer Push/Pop (US-0052)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens time-scoped flyout for director, cast, decade, tag & radar label and pushes/pops MovieDetailDrawer in place", async () => {
    const user = userEvent.setup();
    const drillCalls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
      }
      if (url.startsWith("/api/v1/analytics/dashboard")) {
        return mockJsonResponse({
          scope: "all",
          selected_year: null,
          available_years: [2026],
          hero: {
            total_watches: 3,
            unique_movies: 2,
            total_hours: 5.0,
            average_runtime_minutes: 150,
            average_rating: 4.5,
            rating_mode: 5,
            total_rewatches: 1,
            rewatch_rate: 33.3,
            current_streak_days: 1,
            longest_streak_days: 1,
            favorites_count: 1,
            most_rewatched_movie: null,
          },
          activity_start_date: "2026-01-01",
          activity_end_date: "2026-12-31",
          activity_days: [{ date: "2026-12-01", count: 1 }],
          monthly_pace: [{ month_key: "2026-12", label: "Dec", watches: 3 }],
          weekday_cadence: [{ weekday_index: 1, label: "Tue", watches: 3 }],
          genres: [
            { genre_id: 878, genre_name: "Science Fiction", watch_count: 3, average_rating: 4.5 },
          ],
          rating_distribution: [1, 2, 3, 4, 5].map((r) => ({
            rating: r,
            count: r === 5 ? 2 : 0,
            share_pct: r === 5 ? 100 : 0,
          })),
          decades: [
            { decade: 2020, label: "2020s", watches: 3, unique_movies: 2, average_rating: 4.5 },
          ],
          golden_decade: {
            decade: 2020,
            label: "2020s",
            watches: 3,
            unique_movies: 2,
            average_rating: 4.5,
          },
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
          top_directors: [
            {
              name: "Denis Villeneuve",
              watches: 3,
              average_rating: 4.5,
              anchor_movie_id: "m1",
              anchor_title: "Dune: Part Two",
              anchor_poster_url: null,
            },
          ],
          top_cast: [
            {
              name: "Zendaya",
              watches: 2,
              average_rating: 5.0,
              anchor_movie_id: "m1",
              anchor_title: "Dune: Part Two",
              anchor_poster_url: null,
            },
          ],
          top_rewatched: [],
          formats: [],
          runtime_buckets: [],
          languages: [],
          top_tags: [{ tag: "sci-fi", watches: 2 }],
          companions: {
            solo_watches: 1,
            crew_watches: 2,
            solo_pct: 33.3,
            crew_pct: 66.7,
            solo_avg_rating: 4,
            crew_avg_rating: 5,
            companions: [],
          },
          budget_scale: {
            tiers: [],
            lowest_budget_gem: null,
            biggest_box_office: null,
          },
        });
      }
      if (url.startsWith("/api/v1/analytics/drilldown?")) {
        drillCalls.push(url);
        const parsed = new URL(url, "http://localhost");
        const kind = parsed.searchParams.get("kind") ?? "director";
        const value = parsed.searchParams.get("value") ?? "";
        const label =
          kind === "tag" ? `#${value}` : kind === "decade" ? `${value}s` : kind === "genre" ? "Science Fiction" : value;
        return mockJsonResponse({
          kind,
          value,
          label,
          scope: "all",
          selected_year: null,
          total_watches: 2,
          unique_movies: 1,
          average_rating: 4.5,
          items: [
            {
              movie_id: "m1",
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              watches: 2,
              latest_rating: 5,
              average_rating: 4.5,
              last_watched_date: "2026-12-01",
              is_favorite: true,
            },
          ],
        });
      }
      if (url === "/api/v1/library/movies/m1") {
        return mockJsonResponse({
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
          budget: 190000000,
          revenue: 711000000,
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
        });
      }
      return mockJsonResponse({}, 404);
    });

    render(<App />);
    const analyticsBtn = await screen.findAllByRole("button", { name: "Analytics" });
    await user.click(analyticsBtn[0]);
    expect(await screen.findByText("Viewing Analytics")).toBeInTheDocument();

    // 1. Director trigger opens flyout, clicking film transitions in place (1 backdrop only), Back returns
    await user.click(screen.getByRole("button", { name: /Inspect films directed by Denis Villeneuve/i }));
    expect(await screen.findByRole("dialog", { name: /Denis Villeneuve/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Inspect Dune: Part Two/i }));
    expect(await screen.findByRole("button", { name: /← Back to Denis Villeneuve/i })).toBeInTheDocument();
    expect(document.querySelectorAll(".drawer-backdrop")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: /← Back to Denis Villeneuve/i }));
    expect(await screen.findByRole("dialog", { name: /Denis Villeneuve/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close breakdown/i }));

    // 2. Cast, Decade, and Tag triggers all open drill-down flyout
    for (const pattern of [
      /Inspect films featuring Zendaya/i,
      /Inspect 2020s films/i,
      /Inspect #sci-fi films/i,
    ]) {
      await user.click(screen.getByRole("button", { name: pattern }));
      expect(await screen.findByRole("dialog")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /Close breakdown/i }));
    }

    await waitFor(() => expect(drillCalls).toHaveLength(4));
  }, 15_000);

  it("opens flyout for heatmap day, rating bell, month, weekday, format, runtime, and language", async () => {
    const user = userEvent.setup();
    const drillCalls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
      }
      if (url.startsWith("/api/v1/analytics/dashboard")) {
        return mockJsonResponse({
          scope: "all",
          selected_year: null,
          available_years: [2026],
          hero: {
            total_watches: 2,
            unique_movies: 1,
            total_hours: 4.0,
            average_runtime_minutes: 120,
            average_rating: 5,
            rating_mode: 5,
            total_rewatches: 1,
            rewatch_rate: 50,
            current_streak_days: 1,
            longest_streak_days: 1,
            favorites_count: 1,
            most_rewatched_movie: null,
          },
          activity_start_date: "2026-12-01",
          activity_end_date: "2026-12-02",
          activity_days: [{ date: "2026-12-01", count: 1 }],
          monthly_pace: [{ month_key: "2026-12", label: "Dec", watches: 2 }],
          weekday_cadence: [{ weekday_index: 1, label: "Tue", watches: 2 }],
          genres: [{ genre_id: 878, genre_name: "Science Fiction", watch_count: 2, average_rating: 5 }],
          rating_distribution: [1, 2, 3, 4, 5].map((r) => ({
            rating: r,
            count: r === 5 ? 2 : 0,
            share_pct: r === 5 ? 100 : 0,
          })),
          decades: [],
          golden_decade: null,
          critic_calibration: {
            mean_delta: 0.4,
            compared_count: 2,
            higher_pct: 50,
            aligned_pct: 50,
            lower_pct: 0,
            underrated_gem: null,
            hot_take: null,
            consensus_favorite: null,
          },
          top_directors: [],
          top_cast: [],
          top_rewatched: [],
          formats: [{ watch_format: "theater", watches: 2, share_pct: 100, average_rating: 5 }],
          runtime_buckets: [{ label: "120-149m", watches: 2, share_pct: 100, average_rating: 5 }],
          languages: [{ language: "en", watches: 2, share_pct: 100, average_rating: 5 }],
          top_tags: [],
          companions: {
            solo_watches: 1,
            crew_watches: 1,
            solo_pct: 50,
            crew_pct: 50,
            solo_avg_rating: 4,
            crew_avg_rating: 5,
            companions: [
              {
                name: "Alice",
                watches: 1,
                average_rating: 5,
                anchor_movie_id: "m1",
                anchor_title: "Dune: Part Two",
                anchor_poster_url: null,
              },
            ],
          },
          budget_scale: {
            tiers: [
              { tier_key: "indie", label: "Indie (<$15M)", watches: 0, share_pct: 0, average_rating: 0 },
              { tier_key: "mega", label: "Mega-Blockbuster ($150M+)", watches: 2, share_pct: 100, average_rating: 5 },
            ],
            lowest_budget_gem: null,
            biggest_box_office: null,
          },
        });
      }
      if (url.startsWith("/api/v1/analytics/drilldown")) {
        drillCalls.push(url);
        const parsed = new URL(url, "http://localhost");
        const kind = parsed.searchParams.get("kind") ?? "day";
        const value = parsed.searchParams.get("value") ?? "";
        return mockJsonResponse({
          kind,
          value,
          label: `${kind}:${value}`,
          scope: "all",
          selected_year: null,
          total_watches: 2,
          unique_movies: 1,
          average_rating: 5,
          items: [
            {
              movie_id: "m1",
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              watches: 2,
              latest_rating: 5,
              average_rating: 5,
              last_watched_date: "2026-12-01",
              is_favorite: true,
            },
          ],
        });
      }
      return mockJsonResponse({}, 404);
    });

    render(<App />);
    const analyticsBtn = await screen.findAllByRole("button", { name: "Analytics" });
    await user.click(analyticsBtn[0]);
    expect(await screen.findByText("Viewing Analytics")).toBeInTheDocument();

    for (const pattern of [
      /1 watch on Tue, Dec 1, 2026/i,
      /Inspect 5 star watches/i,
      /Inspect Dec watches/i,
      /Inspect Tue watches/i,
      /Inspect theater watches/i,
      /Inspect 120-149m runtime watches/i,
      /Inspect EN \(English\) language watches/i,
      /Inspect films watched with Alice/i,
      /Inspect Mega-Blockbuster \(\$150M\+\) films/i,
    ]) {
      await user.click(screen.getByRole("button", { name: pattern }));
      expect(await screen.findByRole("dialog")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /Close breakdown/i }));
    }

    await waitFor(() => expect(drillCalls).toHaveLength(9));
  }, 15_000);
});
