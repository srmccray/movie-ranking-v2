import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnalyticsRhythmAndBellCurve } from "../components/AnalyticsRhythmAndBellCurve";
import { GenreRadarChart } from "../components/GenreRadarChart";
import { useAnimatedNumberArray, useAnimatedNumbers } from "../hooks/useAnimatedNumbers";

function NumberProbe({ values }: { values: { count: number; avg: number } }) {
  const animated = useAnimatedNumbers(values, 540);
  return (
    <div>
      <span data-testid="count">{Math.round(animated.count)}</span>
      <span data-testid="avg">{animated.avg.toFixed(1)}</span>
    </div>
  );
}

function ArrayProbe({ values }: { values: number[] }) {
  const animated = useAnimatedNumberArray(values, 540);
  return <span data-testid="arr">{animated.map((n) => n.toFixed(1)).join(",")}</span>;
}

describe("Motion System & 60fps Interpolation (US-0060 / US-0072)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) =>
      window.setTimeout(() => {
        now += 130;
        cb(now);
      }, 130),
    );
    vi.stubGlobal("cancelAnimationFrame", (id: number) => window.clearTimeout(id));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("initializes synchronously and interpolates monotonically over 540ms to updated targets", () => {
    const { rerender } = render(<NumberProbe values={{ count: 10, avg: 2.0 }} />);
    expect(screen.getByTestId("count")).toHaveTextContent("10");
    expect(screen.getByTestId("avg")).toHaveTextContent("2.0");

    rerender(<NumberProbe values={{ count: 20, avg: 4.0 }} />);
    act(() => {
      vi.advanceTimersByTime(265);
    });
    const midCount = Number(screen.getByTestId("count").textContent);
    expect(midCount).toBeGreaterThan(10);
    expect(midCount).toBeLessThan(20);

    act(() => {
      vi.advanceTimersByTime(340);
    });
    expect(screen.getByTestId("count")).toHaveTextContent("20");
    expect(screen.getByTestId("avg")).toHaveTextContent("4.0");
  });

  it("snaps immediately when prefers-reduced-motion: reduce is active", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );

    const { rerender } = render(<ArrayProbe values={[0, 10]} />);
    expect(screen.getByTestId("arr")).toHaveTextContent("0.0,10.0");

    rerender(<ArrayProbe values={[50, 100]} />);
    expect(screen.getByTestId("arr")).toHaveTextContent("50.0,100.0");
  });

  it("morphs GenreRadarChart polygon vertices over 540ms and sets pathLength=1 on Bell Curve", () => {
    const { container } = render(
      <GenreRadarChart
        totalWatches={15}
        genres={[
          { genre_id: 28, genre_name: "Action", watch_count: 10, average_rating: 2.5 },
          { genre_id: 18, genre_name: "Drama", watch_count: 5, average_rating: 5.0 },
        ]}
      />,
    );

    const polyBefore = container.querySelector(".genre-radar-data")?.getAttribute("points");
    expect(polyBefore).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Average Rating" }));
    act(() => {
      vi.advanceTimersByTime(600);
    });

    const polyAfter = container.querySelector(".genre-radar-data")?.getAttribute("points");
    expect(polyAfter).toBeTruthy();
    expect(polyAfter).not.toEqual(polyBefore);

    const bellRes = render(
      <AnalyticsRhythmAndBellCurve
        onDrilldown={vi.fn()}
        dashboard={{
          scope: "all",
          selected_year: null,
          available_years: [2026],
          hero: {
            total_watches: 5,
            unique_movies: 5,
            total_rewatches: 0,
            rewatch_rate: 0,
            total_hours: 10,
            average_runtime_minutes: 120,
            average_rating: 3.5,
            rating_mode: 3,
            longest_streak_days: 2,
            current_streak_days: 1,
            favorites_count: 1,
            most_rewatched_movie: null,
          },
          activity_days: [],
          activity_start_date: "2026-01-01",
          activity_end_date: "2026-12-31",
          genres: [],
          rating_distribution: [
            { rating: 1, count: 0, share_pct: 0 },
            { rating: 2, count: 1, share_pct: 20 },
            { rating: 3, count: 3, share_pct: 60 },
            { rating: 4, count: 1, share_pct: 20 },
            { rating: 5, count: 0, share_pct: 0 },
          ],
          monthly_pace: [],
          weekday_cadence: [],
          decades: [],
          golden_decade: null,
          top_directors: [],
          top_cast: [],
          top_rewatched: [],
          formats: [],
          runtime_buckets: [],
          critic_calibration: {
            compared_count: 0,
            mean_delta: null,
            higher_pct: 0,
            aligned_pct: 0,
            lower_pct: 0,
            underrated_gem: null,
            hot_take: null,
            consensus_favorite: null,
          },
          languages: [],
          top_tags: [],
          companions: {
            solo_watches: 0,
            solo_avg_rating: 0,
            crew_watches: 0,
            crew_avg_rating: 0,
            solo_pct: 0,
            crew_pct: 0,
            companions: [],
          },
          budget_scale: {
            tiers: [],
            lowest_budget_gem: null,
            biggest_box_office: null,
          },
        }}
      />,
    );
    expect(bellRes.container.querySelector(".bell-curve-line")).toHaveAttribute("pathLength", "1");
    expect(bellRes.container.querySelector(".bell-curve-halo")).toHaveAttribute("pathLength", "1");
  });
});
