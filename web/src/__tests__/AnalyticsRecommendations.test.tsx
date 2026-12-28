import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import {
  makeDashboardPayload,
  makeWatchlistItem,
  makeWatchTile,
  mockJsonResponse,
  setTestCsrfCookie,
} from "./testHelpers";

describe("Analytics Recommendations & Top Recommenders Bento Card (US-0140)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Recommendations split & Top Recommenders, opens Drilldown with watchlist items, and navigates to filtered Watchlist", async () => {
    const user = userEvent.setup();
    setTestCsrfCookie();

    const watchlistUrls: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

      if (url === "/api/v1/auth/me") {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 1, items: [makeWatchTile()] });
      }
      if (url.startsWith("/api/v1/analytics/dashboard")) {
        return mockJsonResponse(
          makeDashboardPayload({
            recommendations: {
              total_recommended: 2,
              watched_count: 1,
              unwatched_count: 1,
              watched_pct: 50,
              unwatched_pct: 50,
              watched_avg_rating: 5,
              recommenders: [
                {
                  name: "Maya",
                  total_recommended: 2,
                  watched_count: 1,
                  unwatched_count: 1,
                  hit_rate_pct: 50,
                  watched_avg_rating: 5,
                  top_movie: {
                    movie_id: "mov_1",
                    title: "Dune: Part Two",
                    year: 2024,
                    poster_url: null,
                    watches: 1,
                    average_rating: 5,
                  },
                },
              ],
            },
          }),
        );
      }
      if (url.startsWith("/api/v1/analytics/drilldown")) {
        return mockJsonResponse({
          kind: "recommender",
          value: "Maya",
          label: "Recommended by Maya",
          scope: "all",
          selected_year: null,
          total_watches: 1,
          unique_movies: 1,
          average_rating: 5,
          subtitle: "1 watched · 1 on Watchlist",
          summary_kpis: [
            { label: "Recommended", value: "2" },
            { label: "Watched", value: "1 (50%)" },
            { label: "Avg Rating", value: "5.00 ★" },
          ],
          items: [
            {
              movie_id: "mov_1",
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              watches: 1,
              latest_rating: 5,
              average_rating: 5,
              last_watched_date: "2026-12-15",
              is_favorite: false,
              detail_meta: "Recommended 2026-12-10",
            },
          ],
          secondary_label: "Still on Your Watchlist",
          secondary_items: [
            {
              movie_id: "mov_2",
              title: "Past Lives",
              year: 2023,
              poster_url: null,
              watches: 0,
              latest_rating: 0,
              average_rating: 0,
              last_watched_date: "2026-12-12",
              is_favorite: false,
              detail_meta: "Recommended by Maya",
            },
          ],
        });
      }
      if (url.startsWith("/api/v1/library/watchlist")) {
        watchlistUrls.push(url);
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          unwatched_total: 0,
          watched_total: 1,
          items: [makeWatchlistItem({ recommended_by: ["Maya"], is_watched: true, current_rating: 5 })],
        });
      }
      if (url === "/api/v1/library/vocabulary") {
        return mockJsonResponse({ tags: [], watched_with: [], watchlist_tags: [], recommended_by: [] });
      }
      return mockJsonResponse({});
    });

    render(<App />);
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "Analytics" }).length).toBeGreaterThan(0),
    );
    await user.click(screen.getAllByRole("button", { name: "Analytics" })[0]);

    const recCard = await screen.findByRole("region", {
      name: "Recommendations and top recommenders",
    });
    expect(within(recCard).getByText("Watched: 1 (50%)")).toBeInTheDocument();
    expect(within(recCard).getByText("Unwatched: 1 (50%)")).toBeInTheDocument();

    await user.click(within(recCard).getByRole("button", { name: "Inspect recommendations from Maya" }));
    const drawer = await screen.findByRole("dialog", { name: "Recommended by Maya" });
    expect(within(drawer).getByText("Still on Your Watchlist")).toBeInTheDocument();
    expect(within(drawer).getByText(/Past Lives/)).toBeInTheDocument();
    expect(within(drawer).getByText(/Unwatched · Recommended 2026-12-12/)).toBeInTheDocument();

    await user.click(within(drawer).getByRole("button", { name: "Open in Watchlist →" }));
    await waitFor(() =>
      expect(watchlistUrls.some((u) => u.includes("recommended_by=Maya") && u.includes("status=all"))).toBe(true),
    );
  });
});
