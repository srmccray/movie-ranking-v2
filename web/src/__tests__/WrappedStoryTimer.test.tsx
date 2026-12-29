import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { YearInReviewView } from "../components/wrapped/YearInReviewView";
import { getWrappedSlideDurationMs } from "../hooks/useWrappedStoryTimer";

function mockWrappedFetch() {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(
      JSON.stringify({
        selected_year: 2026,
        scope: "year",
        available_years: [2026],
        total_watches: 5,
        unique_movies: 5,
        total_rewatches: 0,
        total_runtime_minutes: 600,
        total_hours: 10.0,
        average_rating: 4.4,
        longest_streak_days: 3,
        peak_month: null,
        genres: [
          {
            genre_id: 878,
            genre_name: "Science Fiction",
            watch_count: 5,
            average_rating: 4.4,
            representative_title: "Arrival",
            representative_poster_url: null,
          },
        ],
        archetype: { title: "Sci-Fi Explorer", tagline: "Curious mind." },
        top_directors: [],
        top_cast: [],
        era_span: null,
        biggest_blockbuster: null,
        hidden_gem: null,
        format_breakdown: [],
        podium: [
          {
            movie_id: "m1",
            title: "Arrival",
            year: 2016,
            poster_url: null,
            rating: 5,
            is_favorite: true,
            watch_count: 1,
          },
        ],
        slides_available: ["opening", "genres", "podium"],
        first_watch: null,
        latest_watch: null,
        opening_posters: [],
        top_genre_posters: [],
        rhythm: null,
        hits: null,
        duds: null,
        hot_takes: null,
        crew: null,
        world_passport: null,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    ),
  );
}

async function renderLoadedWrapped() {
  mockWrappedFetch();
  render(<YearInReviewView />);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("Wrapped Adaptive Story Timer & 4-Beat Choreography (US-0061)", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("maps adaptive durations for opening (6000ms), middle chapters (7500ms), and terminal podium (null)", () => {
    expect(getWrappedSlideDurationMs("opening")).toBe(6000);
    expect(getWrappedSlideDurationMs("rhythm")).toBe(7500);
    expect(getWrappedSlideDurationMs("genres")).toBe(7500);
    expect(getWrappedSlideDurationMs("hits")).toBe(7500);
    expect(getWrappedSlideDurationMs("duds")).toBe(7500);
    expect(getWrappedSlideDurationMs("hot_takes")).toBe(7500);
    expect(getWrappedSlideDurationMs("credits")).toBe(7500);
    expect(getWrappedSlideDurationMs("crew")).toBe(7500);
    expect(getWrappedSlideDurationMs("eras")).toBe(7500);
    expect(getWrappedSlideDurationMs("podium")).toBeNull();
  });

  it("auto-advances 6000ms -> 7500ms and stops cleanly on terminal podium", async () => {
    vi.useFakeTimers();
    await renderLoadedWrapped();

    expect(screen.getByText("5 Films")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5900);
    });
    expect(screen.getByText("5 Films")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText("Sci-Fi Explorer")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(7400);
    });
    expect(screen.getByText("Sci-Fi Explorer")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screen.getByText("Top Rated Podium")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(30000);
    });
    expect(screen.getByText("Top Rated Podium")).toBeInTheDocument();
  });

  it("conserves remaining ms across Pause/Play button and Space shortcut", async () => {
    vi.useFakeTimers();
    await renderLoadedWrapped();

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(screen.getByText("5 Films")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pause story timer" }));
    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(screen.getByText("5 Films")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: " ", code: "Space" });
    act(() => {
      vi.advanceTimersByTime(3400);
    });
    expect(screen.getByText("5 Films")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(screen.getByText("Sci-Fi Explorer")).toBeInTheDocument();
  });

  it("freezes during >=200ms press-and-hold and suppresses accidental edge-tap advance", async () => {
    vi.useFakeTimers();
    await renderLoadedWrapped();

    const stage = screen.getByRole("region", { name: "Year in review story deck" });
    fireEvent.pointerDown(stage);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(stage).toHaveAttribute("data-story-paused", "true");

    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText("5 Films")).toBeInTheDocument();

    fireEvent.pointerUp(stage);
    fireEvent.click(screen.getByRole("button", { name: "Edge tap next" }));
    expect(screen.getByText("5 Films")).toBeInTheDocument();
  });

  it("lights active segment on Slide 1 and Slide 2 with aria-current and resets progress synchronously", async () => {
    vi.useFakeTimers();
    await renderLoadedWrapped();

    const seg1 = screen.getByRole("button", { name: "Slide 1 of 3" });
    expect(seg1).toHaveAttribute("aria-current", "step");
    expect(seg1).toHaveClass("is-active");
    expect(seg1.style.getPropertyValue("--story-progress")).toBe("0.1000");

    fireEvent.click(screen.getByRole("button", { name: "Pause story timer" }));
    expect(seg1.style.getPropertyValue("--story-progress")).toBe("1.0000");

    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    const seg2 = screen.getByRole("button", { name: "Slide 2 of 3" });
    expect(seg1).toHaveClass("is-filled");
    expect(seg2).toHaveAttribute("aria-current", "step");
    expect(seg2).toHaveClass("is-active");
    expect(seg2.style.getPropertyValue("--story-progress")).toBe("1.0000");
  });

  it("freezes non-destructively on document visibilitychange and defaults to paused under prefers-reduced-motion", async () => {
    vi.useFakeTimers();
    await renderLoadedWrapped();

    const stage = screen.getByRole("region", { name: "Year in review story deck" });
    act(() => {
      vi.advanceTimersByTime(2500);
    });

    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(stage).toHaveAttribute("data-story-paused", "true");
    expect(screen.getByRole("button", { name: "Pause story timer" })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText("5 Films")).toBeInTheDocument();

    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(stage).toHaveAttribute("data-story-paused", "false");

    act(() => {
      vi.advanceTimersByTime(3600);
    });
    expect(screen.getByText("Sci-Fi Explorer")).toBeInTheDocument();

    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    await renderLoadedWrapped();
    expect(screen.getAllByRole("button", { name: "Play story timer" }).length).toBeGreaterThan(0);
  });
});
