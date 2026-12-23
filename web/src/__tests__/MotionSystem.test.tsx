import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GenreRadarChart } from "../components/GenreRadarChart";
import { useAnimatedNumberArray, useAnimatedNumbers } from "../hooks/useAnimatedNumbers";

function NumberProbe({ values }: { values: { count: number; avg: number } }) {
  const animated = useAnimatedNumbers(values, 260);
  return (
    <div>
      <span data-testid="count">{Math.round(animated.count)}</span>
      <span data-testid="avg">{animated.avg.toFixed(1)}</span>
    </div>
  );
}

function ArrayProbe({ values }: { values: number[] }) {
  const animated = useAnimatedNumberArray(values, 260);
  return <span data-testid="arr">{animated.map((n) => n.toFixed(1)).join(",")}</span>;
}

describe("Motion System & 60fps Interpolation (US-0060)", () => {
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
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("initializes synchronously and interpolates monotonically to updated targets", () => {
    const { rerender } = render(<NumberProbe values={{ count: 10, avg: 2.0 }} />);
    expect(screen.getByTestId("count")).toHaveTextContent("10");
    expect(screen.getByTestId("avg")).toHaveTextContent("2.0");

    rerender(<NumberProbe values={{ count: 20, avg: 4.0 }} />);
    act(() => {
      vi.advanceTimersByTime(135);
    });
    const midCount = Number(screen.getByTestId("count").textContent);
    expect(midCount).toBeGreaterThan(10);
    expect(midCount).toBeLessThanOrEqual(20);

    act(() => {
      vi.advanceTimersByTime(200);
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

  it("morphs GenreRadarChart polygon vertices when toggling Watch Count <-> Average Rating", () => {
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
      vi.advanceTimersByTime(320);
    });

    const polyAfter = container.querySelector(".genre-radar-data")?.getAttribute("points");
    expect(polyAfter).toBeTruthy();
    expect(polyAfter).not.toEqual(polyBefore);
  });
});
