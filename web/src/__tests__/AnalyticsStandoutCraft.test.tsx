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

describe("Standout Craft Analytics Bento Card (US-0153, US-0160)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders What Stood Out card and opens aspect drilldowns + Movies cross-links", async () => {
    const user = userEvent.setup();
    const watchRequests: string[] = [];

    createMockApiFetch(
      (url) => {
        if (url.startsWith("/api/v1/library/watches?")) {
          watchRequests.push(url);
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
            items: [
              {
                movie_id: "mov_1",
                title: "Dune: Part Two",
                year: 2024,
                poster_url: null,
                watches: 1,
                latest_rating: 5,
                average_rating: 4.75,
                last_watched_date: "2026-12-10",
                is_favorite: true,
              },
            ],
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
          standout_aspects: [
            { aspect: "visuals", label: "Visuals", watches: 3, share_pct: 100.0, average_rating: 4.5 },
          ],
        }),
      },
    );

    render(<App />);
    const analyticsTabs = await screen.findAllByRole("button", { name: /^Analytics/i });
    await user.click(analyticsTabs[0]);

    expect(
      await screen.findByRole("heading", { name: /What Stood Out \(Craft & Vibes\)/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Platforms & Screenings/i })).toBeNull();

    await user.click(screen.getByRole("button", { name: /Inspect Visuals standout watches/i }));
    expect(await screen.findByRole("heading", { name: "Standout: Visuals" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Open in Movies/i }));
    await waitFor(() =>
      expect(watchRequests.some((u) => u.includes("standout_aspect=visuals"))).toBe(true),
    );
  });
});
