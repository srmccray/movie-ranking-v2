import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { createMockApiFetch, makeDashboardPayload } from "./testHelpers";

describe("Analytics Hero KPI Flyouts Slice 1 (US-0129)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens Watches, Watch Time, and Avg Rating flyouts with sort toggle and Movies cross-links", async () => {
    const user = userEvent.setup();
    const feedCalls: string[] = [];

    createMockApiFetch(
      (url) => {
        if (url.startsWith("/api/v1/library/watches?")) {
          feedCalls.push(url);
        }
        if (url.startsWith("/api/v1/analytics/drilldown")) {
          const params = new URL(url, "http://localhost").searchParams;
          const value = params.get("value") ?? "";
          if (value === "watches") {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  kind: "kpi",
                  value: "watches",
                  label: "Watch Log",
                  scope: "all",
                  selected_year: null,
                  total_watches: 2,
                  unique_movies: 2,
                  average_rating: 4.0,
                  subtitle: "2026-11-01 → 2026-12-01",
                  summary_kpis: [
                    { label: "Watches", value: "2" },
                    { label: "Unique Films", value: "2" },
                    { label: "Avg Rating", value: "4.00 ★" },
                  ],
                  items: [
                    {
                      movie_id: "m1",
                      title: "Dune: Part Two",
                      year: 2024,
                      poster_url: null,
                      watches: 1,
                      latest_rating: 5,
                      average_rating: 5,
                      last_watched_date: "2026-12-01",
                      is_favorite: true,
                      detail_meta: "Watched 2026-12-01",
                    },
                  ],
                }),
                { status: 200, headers: { "Content-Type": "application/json" } },
              ),
            );
          }
          if (value === "watch_time") {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  kind: "kpi",
                  value: "watch_time",
                  label: "Watch Time & Runtimes",
                  scope: "all",
                  selected_year: null,
                  total_watches: 2,
                  unique_movies: 2,
                  average_rating: 4.0,
                  subtitle: null,
                  summary_kpis: [
                    { label: "Total Time", value: "4.8h" },
                    { label: "Avg Runtime", value: "144m" },
                    { label: "Full Days", value: "0.2d" },
                  ],
                  items: [
                    {
                      movie_id: "m1",
                      title: "Dune: Part Two",
                      year: 2024,
                      poster_url: null,
                      watches: 1,
                      latest_rating: 5,
                      average_rating: 5,
                      last_watched_date: "2026-12-01",
                      is_favorite: true,
                      detail_meta: "166m (2h 46m)",
                    },
                  ],
                }),
                { status: 200, headers: { "Content-Type": "application/json" } },
              ),
            );
          }
          if (value === "avg_rating") {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  kind: "kpi",
                  value: "avg_rating",
                  label: "Rating Leaderboard",
                  scope: "all",
                  selected_year: null,
                  total_watches: 2,
                  unique_movies: 2,
                  average_rating: 4.0,
                  subtitle: null,
                  summary_kpis: [
                    { label: "Mean", value: "4.00 ★" },
                    { label: "Mode", value: "5 ★" },
                    { label: "5 ★ Share", value: "50%" },
                  ],
                  items: [
                    {
                      movie_id: "m1",
                      title: "Top Film",
                      year: 2024,
                      poster_url: null,
                      watches: 1,
                      latest_rating: 5,
                      average_rating: 5,
                      last_watched_date: "2026-12-01",
                      is_favorite: true,
                      detail_meta: null,
                    },
                    {
                      movie_id: "m2",
                      title: "Low Film",
                      year: 2020,
                      poster_url: null,
                      watches: 1,
                      latest_rating: 2,
                      average_rating: 2,
                      last_watched_date: "2026-11-01",
                      is_favorite: false,
                      detail_meta: null,
                    },
                  ],
                }),
                { status: 200, headers: { "Content-Type": "application/json" } },
              ),
            );
          }
        }
        return null;
      },
      {
        dashboard: makeDashboardPayload({
          hero: {
            total_watches: 2,
            unique_movies: 2,
            total_hours: 4.8,
            average_runtime_minutes: 144,
            average_rating: 4.0,
            rating_mode: 5,
            total_rewatches: 0,
            rewatch_rate: 0,
            current_streak_days: 0,
            longest_streak_days: 1,
            favorites_count: 1,
            most_rewatched_movie: null,
          },
        }),
      },
    );

    render(<App />);
    await user.click((await screen.findAllByRole("button", { name: "Analytics" }))[0]);
    expect(await screen.findByText("Viewing Analytics")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Inspect Watches log/i }));
    expect(await screen.findByText("Watch Log")).toBeInTheDocument();
    expect(screen.getByText("Watched 2026-12-01")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close breakdown/i }));

    await user.click(screen.getByRole("button", { name: /Inspect Watch Time breakdown/i }));
    expect(await screen.findByText("Watch Time & Runtimes")).toBeInTheDocument();
    expect(screen.getByText("166m (2h 46m)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close breakdown/i }));

    await user.click(screen.getByRole("button", { name: /Inspect Avg Rating leaderboard/i }));
    expect(await screen.findByText("Rating Leaderboard")).toBeInTheDocument();
    const lowestBtn = screen.getByRole("button", { name: "Lowest First" });
    await user.click(lowestBtn);
    const filmBtns = screen.getAllByRole("button", { name: /^Inspect (Top|Low) Film$/ });
    expect(filmBtns[0]).toHaveAttribute("aria-label", "Inspect Low Film");

    await user.click(screen.getByRole("button", { name: /Open in Movies/i }));
    await waitFor(() => expect(feedCalls.some((u) => u.includes("sort=rating"))).toBe(true));
  }, 15_000);

  it("opens Rewatch Rate (with 0-rewatch candidates), Best Streak, and Favorites flyouts (US-0130)", async () => {
    const user = userEvent.setup();
    const feedCalls: string[] = [];

    createMockApiFetch(
      (url) => {
        if (url.startsWith("/api/v1/library/watches?")) {
          feedCalls.push(url);
        }
        if (url.startsWith("/api/v1/analytics/drilldown")) {
          const params = new URL(url, "http://localhost").searchParams;
          const value = params.get("value") ?? "";
          if (value === "rewatches") {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  kind: "kpi",
                  value: "rewatches",
                  label: "Rewatched Films",
                  scope: "all",
                  selected_year: null,
                  total_watches: 0,
                  unique_movies: 0,
                  average_rating: 0,
                  subtitle: "No rewatches logged in this scope yet.",
                  summary_kpis: [
                    { label: "Rewatch Rate", value: "0.0%" },
                    { label: "Rewatches", value: "0" },
                    { label: "Rewatched Films", value: "0" },
                  ],
                  items: [],
                  secondary_label: "Top Rewatch Candidates",
                  secondary_items: [
                    {
                      movie_id: "m-cand",
                      title: "The Princess Bride",
                      year: 1987,
                      poster_url: null,
                      watches: 1,
                      latest_rating: 5,
                      average_rating: 5,
                      last_watched_date: "2026-12-01",
                      is_favorite: true,
                      detail_meta: "Favorite · Ready to rewatch",
                    },
                  ],
                }),
                { status: 200, headers: { "Content-Type": "application/json" } },
              ),
            );
          }
          if (value === "streak") {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  kind: "kpi",
                  value: "streak",
                  label: "Best Viewing Streak",
                  scope: "all",
                  selected_year: null,
                  total_watches: 2,
                  unique_movies: 2,
                  average_rating: 4.5,
                  subtitle: "2026-12-01 → 2026-12-02",
                  summary_kpis: [
                    { label: "Best Streak", value: "2d" },
                    { label: "Films in Streak", value: "2" },
                    { label: "Avg Rating", value: "4.50 ★" },
                  ],
                  items: [
                    {
                      movie_id: "m1",
                      title: "Dune: Part Two",
                      year: 2024,
                      poster_url: null,
                      watches: 1,
                      latest_rating: 5,
                      average_rating: 5,
                      last_watched_date: "2026-12-01",
                      is_favorite: true,
                      detail_meta: "Day 1 · 2026-12-01",
                    },
                  ],
                  secondary_label: null,
                  secondary_items: [],
                }),
                { status: 200, headers: { "Content-Type": "application/json" } },
              ),
            );
          }
          if (value === "favorites") {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  kind: "kpi",
                  value: "favorites",
                  label: "Favorite Films ♥",
                  scope: "all",
                  selected_year: null,
                  total_watches: 1,
                  unique_movies: 1,
                  average_rating: 5.0,
                  subtitle: null,
                  summary_kpis: [
                    { label: "Favorites", value: "1" },
                    { label: "Scope Share", value: "50%" },
                    { label: "Avg Rating", value: "5.00 ★" },
                  ],
                  items: [
                    {
                      movie_id: "m1",
                      title: "Dune: Part Two",
                      year: 2024,
                      poster_url: null,
                      watches: 1,
                      latest_rating: 5,
                      average_rating: 5,
                      last_watched_date: "2026-12-01",
                      is_favorite: true,
                      detail_meta: "Loved · Watched 2026-12-01",
                    },
                  ],
                  secondary_label: null,
                  secondary_items: [],
                }),
                { status: 200, headers: { "Content-Type": "application/json" } },
              ),
            );
          }
        }
        return null;
      },
      {
        dashboard: makeDashboardPayload({
          hero: {
            total_watches: 2,
            unique_movies: 2,
            total_hours: 4.8,
            average_runtime_minutes: 144,
            average_rating: 4.0,
            rating_mode: 5,
            total_rewatches: 0,
            rewatch_rate: 0,
            current_streak_days: 0,
            longest_streak_days: 2,
            favorites_count: 1,
            most_rewatched_movie: null,
          },
        }),
      },
    );

    render(<App />);
    await user.click((await screen.findAllByRole("button", { name: "Analytics" }))[0]);
    expect(await screen.findByText("Viewing Analytics")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Inspect Rewatch Rate breakdown/i }));
    expect(await screen.findByRole("heading", { name: "Rewatched Films" })).toBeInTheDocument();
    expect(screen.getByText("Top Rewatch Candidates")).toBeInTheDocument();
    expect(screen.getByText("Favorite · Ready to rewatch")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Open in Movies/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close breakdown/i }));

    await user.click(screen.getByRole("button", { name: /Inspect Best Streak window/i }));
    expect(await screen.findByText("Best Viewing Streak")).toBeInTheDocument();
    expect(screen.getByText("Day 1 · 2026-12-01")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close breakdown/i }));

    await user.click(screen.getByRole("button", { name: /Inspect Favorites/i }));
    expect(await screen.findByText("Favorite Films ♥")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Open in Movies/i }));
    await waitFor(() => expect(feedCalls.some((u) => u.includes("favorites_only=true"))).toBe(true));
  }, 15_000);
});
