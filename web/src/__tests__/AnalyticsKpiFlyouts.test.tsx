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
});
