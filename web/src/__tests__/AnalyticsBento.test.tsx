import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { buildBellCurveGeometry } from "../components/analytics/AnalyticsRhythmAndBellCurve";
import { mockJsonResponse } from "./testHelpers";

describe("Analytics Bento Core & Genre Cross-Link (US-0043)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders time-scope pills, 6 KPIs, bell curve, and cross-links genre click to Movies", async () => {
    const user = userEvent.setup();
    const calls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      calls.push(url);
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ sub: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
      }
      if (url.startsWith("/api/v1/analytics/dashboard")) {
        const parsed = new URL(url, "http://localhost");
        const scope = parsed.searchParams.get("scope") ?? "all";
        const year = parsed.searchParams.get("year");
        return mockJsonResponse({
          scope,
          selected_year: year ? Number(year) : null,
          available_years: [2027, 2026],
          hero: {
            total_watches: scope === "year" ? 4 : 12,
            unique_movies: scope === "year" ? 4 : 10,
            total_hours: 24.5,
            average_runtime_minutes: 122,
            average_rating: 4.25,
            rating_mode: 4,
            total_rewatches: 2,
            rewatch_rate: 16.7,
            current_streak_days: 2,
            longest_streak_days: 5,
            favorites_count: 3,
            most_rewatched_movie: null,
          },
          activity_start_date: "2027-01-01",
          activity_end_date: "2027-12-31",
          activity_days: [{ date: "2027-02-14", count: 2 }],
          monthly_pace: [{ month_key: "2027-02", label: "Feb", watches: 2 }],
          weekday_cadence: [{ weekday_index: 6, label: "Sun", watches: 2 }],
          genres: [
            {
              genre_id: 878,
              genre_name: "Science Fiction",
              watch_count: 5,
              average_rating: 4.6,
            },
          ],
          rating_distribution: [1, 2, 3, 4, 5].map((r) => ({
            rating: r,
            count: r === 4 ? 6 : 1,
            share_pct: r === 4 ? 60 : 10,
          })),
          decades: [
            { decade: 2020, label: "2020s", watches: 5, unique_movies: 4, average_rating: 4.6 },
          ],
          golden_decade: {
            decade: 2020,
            label: "2020s",
            watches: 5,
            unique_movies: 4,
            average_rating: 4.6,
          },
          critic_calibration: {
            mean_delta: 0.4,
            compared_count: 5,
            higher_pct: 60,
            aligned_pct: 40,
            lower_pct: 0,
            underrated_gem: {
              movie_id: "m1",
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              user_rating: 5,
              tmdb_five_star: 4.1,
              delta: 0.9,
            },
            hot_take: null,
            consensus_favorite: null,
          },
          top_directors: [
            {
              name: "Denis Villeneuve",
              watches: 4,
              average_rating: 4.75,
              anchor_movie_id: "m1",
              anchor_title: "Dune: Part Two",
              anchor_poster_url: null,
            },
          ],
          top_cast: [],
          top_rewatched: [],
          formats: [{ watch_format: "home", watches: 5, share_pct: 100, average_rating: 4.6 }],
          runtime_buckets: [{ label: "150m+", watches: 5, share_pct: 100, average_rating: 4.6 }],
          languages: [{ language: "en", watches: 5, share_pct: 100, average_rating: 4.6 }],
          top_tags: [{ tag: "sci-fi", watches: 4 }],
          companions: {
            solo_watches: 2,
            crew_watches: 3,
            solo_pct: 40,
            crew_pct: 60,
            solo_avg_rating: 4.0,
            crew_avg_rating: 4.5,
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
        return mockJsonResponse({
          kind: "genre",
          value: "878",
          label: "Science Fiction",
          scope: "all",
          selected_year: null,
          total_watches: 5,
          unique_movies: 1,
          average_rating: 4.6,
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
          top_cast: ["Timothee Chalamet"],
          vote_average: 8.2,
          vote_count: 5000,
          budget: 190000000,
          revenue: 711000000,
          imdb_id: "tt15239678",
          imdb_url: "https://www.imdb.com/title/tt15239678/",
          original_language: "en",
          current_rating: 5,
          watch_count: 1,
          first_watched_at: "2026-12-01T12:00:00Z",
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

    expect(await screen.findByText("Rating Bell Curve")).toBeInTheDocument();
    expect(document.querySelector(".bell-curve-line")?.getAttribute("d")).toContain("M 0,100");
    expect(document.querySelector(".bell-curve-halo")?.getAttribute("d")).toContain("M 0,100");
    expect(document.querySelectorAll(".bell-peak-dot")).toHaveLength(5);
    const bellFills = Array.from(document.querySelectorAll<HTMLElement>(".bell-fill"));
    expect(bellFills).toHaveLength(5);
    for (const fill of bellFills) {
      expect(parseFloat(fill.style.height)).toBeGreaterThan(0);
    }
    expect(screen.getAllByText("Mode: 4 ★").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("+0.40 ★ vs TMDB")).toBeInTheDocument();
    expect(screen.queryByText("Top Genres")).not.toBeInTheDocument();

    // Deep-dive cards & MovieDetailDrawer cross-link
    expect(screen.getByText(/Golden Decade: 2020s/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Inspect underrated gem Dune: Part Two/i }));
    expect(await screen.findByRole("dialog", { name: /Dune: Part Two/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close movie details/i }));

    // Dynamic future year 2027 pill switches dashboard scope
    await user.click(screen.getByRole("button", { name: "2027" }));
    expect(await screen.findByText("4")).toBeInTheDocument();

    // Clicking integrated genre bar opens time-scoped drill-down flyout in place; Open in Movies jumps to Movies
    await user.click(screen.getAllByRole("button", { name: /Inspect Science Fiction films/i })[0]);
    expect(await screen.findByRole("dialog", { name: /Science Fiction/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Open in Movies/i }));
    await waitFor(() =>
      expect(calls.some((u) => u.includes("/api/v1/library/watches?") && u.includes("genre_id=878"))).toBe(
        true,
      ),
    );
  });

  it("computes baseline-anchored bell curve geometry across sparse and full buckets", () => {
    const geo = buildBellCurveGeometry([
      { rating: 1, count: 0 },
      { rating: 2, count: 3 },
      { rating: 3, count: 10 },
      { rating: 4, count: 5 },
      { rating: 5, count: 1 },
    ]);
    expect(geo.maxCount).toBe(10);
    expect(geo.points[0].heightPct).toBe(0);
    expect(geo.points[0].y).toBe(100);
    expect(geo.points[2].heightPct).toBe(100);
    expect(geo.points[2].y).toBe(0);
    expect(geo.points[4].heightPct).toBe(12);
    expect(geo.linePath).toContain("M 0,100");
    expect(geo.linePath).toContain("475,100 500,100");
    expect(geo.areaPath).toMatch(/L 500,100 L 0,100 Z$/);
    const geo10 = buildBellCurveGeometry(
      [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((r) => ({
        rating: r,
        count: r === 4.5 ? 6 : 0,
      })),
    );
    expect(geo10.maxCount).toBe(6);
    expect(geo10.points[8].heightPct).toBe(100);
    expect(geo10.linePath).toContain("975,100 1000,100");
    expect(geo10.areaPath).toMatch(/L 1000,100 L 0,100 Z$/);
  });
});
