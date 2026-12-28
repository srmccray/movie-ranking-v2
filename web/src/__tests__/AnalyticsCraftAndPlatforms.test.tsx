import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import {
  createMockApiFetch,
  makeDashboardPayload,
  mockJsonResponse,
  setTestCsrfCookie,
} from "./testHelpers";

describe("Platforms & Standout Craft Analytics Bento Cards (US-0153)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Platforms & Screenings and What Stood Out cards and opens drilldowns + Movies cross-links", async () => {
    const user = userEvent.setup();
    const watchRequests: string[] = [];

    createMockApiFetch(
      (url) => {
        if (url.startsWith("/api/v1/library/watches?")) {
          watchRequests.push(url);
        }
        if (url.startsWith("/api/v1/analytics/drilldown?kind=platform")) {
          return mockJsonResponse({
            kind: "platform",
            value: "IMAX",
            label: "IMAX Watches",
            scope: "all",
            selected_year: null,
            total_watches: 2,
            unique_movies: 2,
            average_rating: 4.75,
            items: [
              {
                movie_id: "mov_1",
                title: "Dune: Part Two",
                year: 2024,
                poster_url: null,
                watches: 2,
                latest_rating: 5,
                average_rating: 4.75,
                last_watched_date: "2026-12-10",
                is_favorite: true,
              },
            ],
          });
        }
        if (url.startsWith("/api/v1/analytics/drilldown?kind=aspect")) {
          return mockJsonResponse({
            kind: "aspect",
            value: "visuals",
            label: "Standout: Visuals",
            scope: "all",
            selected_year: null,
            total_watches: 3,
            unique_movies: 3,
            average_rating: 4.5,
            items: [],
          });
        }
        return null;
      },
      {
        dashboard: makeDashboardPayload({
          hero: {
            total_watches: 3,
            unique_movies: 3,
            total_hours: 6,
            average_runtime_minutes: 120,
            average_rating: 4.5,
            rating_mode: 4.5,
            total_rewatches: 0,
            rewatch_rate: 0,
            current_streak_days: 1,
            longest_streak_days: 1,
            favorites_count: 1,
            most_rewatched_movie: null,
          },
          platforms: [
            { platform: "IMAX", watches: 2, share_pct: 66.7, average_rating: 4.75 },
            { platform: "Criterion", watches: 1, share_pct: 33.3, average_rating: 4.0 },
          ],
          standout_aspects: [
            { aspect: "visuals", label: "Visuals", watches: 3, share_pct: 100.0, average_rating: 4.5 },
          ],
        }),
      },
    );

    render(<App />);
    const analyticsTabs = await screen.findAllByRole("button", { name: /^Analytics/i });
    await user.click(analyticsTabs[0]);

    expect(await screen.findByRole("heading", { name: /Platforms & Screenings/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /What Stood Out \(Craft & Vibes\)/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Inspect IMAX platform watches/i }));
    expect(await screen.findByRole("heading", { name: "IMAX Watches" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Open in Movies/i }));
    await waitFor(() =>
      expect(watchRequests.some((u) => u.includes("watch_platform=IMAX"))).toBe(true),
    );
  });
});
