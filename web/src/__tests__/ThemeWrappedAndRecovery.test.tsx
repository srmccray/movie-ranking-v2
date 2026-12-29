import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { ActivityHeatmap } from "../components/analytics/ActivityHeatmap";
import { GenreRadarChart } from "../components/analytics/GenreRadarChart";
import {
  applyDrilldownToWatchFilters,
  canDrilldownOpenInMovies,
} from "../utils/drilldownFilters";
import { mockJsonResponse, setTestCsrfCookie } from "./testHelpers";

describe("Analytics Scope Copy, Radar Focus, People Cross-Links & Feed Error Recovery (US-0100)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders scope-accurate ActivityHeatmap subtitle for year, rolling_12m, and all", () => {
    const props = {
      activity: [{ date: "2025-05-01", count: 2 }],
      startDate: "2025-01-01",
      endDate: "2025-12-31",
    };

    const { rerender } = render(<ActivityHeatmap {...props} scope="year" selectedYear={2025} />);
    expect(screen.getByText("2 watches in 2025")).toBeInTheDocument();

    rerender(<ActivityHeatmap {...props} scope="rolling_12m" selectedYear={null} />);
    expect(screen.getByText("2 watches in the last 12 months")).toBeInTheDocument();

    rerender(<ActivityHeatmap {...props} scope="all" selectedYear={null} />);
    expect(screen.getByText("2 watches in the last year")).toBeInTheDocument();
  });

  it("supports director and cast cross-links into Movies search filters", () => {
    expect(canDrilldownOpenInMovies("director", "Denis Villeneuve")).toBe(true);
    expect(canDrilldownOpenInMovies("cast", "Rebecca Ferguson")).toBe(true);

    expect(applyDrilldownToWatchFilters({ favorites_only: true }, "director", "Denis Villeneuve")).toEqual({
      favorites_only: true,
      q: "Denis Villeneuve",
    });
    expect(applyDrilldownToWatchFilters({}, "cast", "Rebecca Ferguson")).toEqual({
      q: "Rebecca Ferguson",
    });
  });

  it("passes the matching genre label button element when clicking an SVG radar point", () => {
    const onSelectGenre = vi.fn();
    const { container } = render(
      <GenreRadarChart
        genres={[
          { genre_id: 878, genre_name: "Science Fiction", watch_count: 4, average_rating: 4.5 },
        ]}
        totalWatches={4}
        onSelectGenre={onSelectGenre}
      />,
    );

    const point = container.querySelector("circle.genre-radar-point");
    expect(point).not.toBeNull();
    fireEvent.click(point!);

    const expectedBtn = screen.getAllByRole("button", { name: "Inspect Science Fiction films" })[0];
    expect(onSelectGenre).toHaveBeenCalledWith(878, expectedBtn);
  });

  it("surfaces watch-feed load errors with Retry instead of a false empty state", async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ sub: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        if (shouldFail) {
          return mockJsonResponse({ detail: "Database temporarily unavailable" }, 503);
        }
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          items: [
            {
              watch_id: "w_1",
              entry_id: "ent_1",
              movie_id: "mov_1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              rating: 5,
              watched_at: "2026-12-01T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 1,
              notes: null,
              would_not_rewatch: false,
              watch_format: "theater",
              watched_with: [],
              is_favorite: false,
              tags: [],
            },
          ],
        });
      }
      return mockJsonResponse({}, 404);
    });

    render(<App />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Database temporarily unavailable");
    expect(screen.queryByText("Your watch library is empty")).not.toBeInTheDocument();

    shouldFail = false;
    await user.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("Dune: Part Two")).toBeInTheDocument());
  });
});
