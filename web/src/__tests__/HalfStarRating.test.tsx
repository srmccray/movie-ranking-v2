import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MovieDetailSections } from "../components/common/MovieDetailSections";
import { PosterWallGrid } from "../components/library/PosterWallGrid";
import { StarRating } from "../components/common/StarRating";
import { formatRating } from "../constants";
import { makeMovieDetail, makeWatchTile } from "./testHelpers";

describe("Half-Star <StarRating> & Formatting Parity (US-0147)", () => {
  it("formats whole and half-star ratings consistently", () => {
    expect(formatRating(4)).toBe("4");
    expect(formatRating(4.0)).toBe("4");
    expect(formatRating(4.5)).toBe("4.5");
    expect(formatRating(0.5)).toBe("0.5");
  });

  it("supports left-half pointer selection, repeat-tap toggle, and 0.5 keyboard steps", async () => {
    const user = userEvent.setup();
    function Harness({ initial = 0 }: { initial?: number }) {
      const [val, setVal] = useState(initial);
      return <StarRating value={val} onChange={setVal} label="Half rating" />;
    }

    render(<Harness initial={0} />);
    const group = screen.getByRole("radiogroup", { name: "Half rating" });
    const star4 = screen.getByRole("radio", { name: "4 stars" });
    const star1 = screen.getByRole("radio", { name: "1 star" });

    vi.spyOn(star4, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 28,
      height: 28,
      right: 28,
      bottom: 28,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    vi.spyOn(star1, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 28,
      height: 28,
      right: 28,
      bottom: 28,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    // Left half of 4th star -> 3.5
    fireEvent.click(star4, { clientX: 6, detail: 1 });
    expect(group).toHaveAttribute("data-rating-value", "3.5");
    expect(star4).toHaveClass("star-half");

    // Keyboard ArrowRight -> 4, ArrowRight -> 4.5, ArrowLeft -> 4
    star4.focus();
    await user.keyboard("{ArrowRight}");
    expect(group).toHaveAttribute("data-rating-value", "4");
    await user.keyboard("{ArrowRight}");
    expect(group).toHaveAttribute("data-rating-value", "4.5");
    await user.keyboard("{ArrowLeft}");
    expect(group).toHaveAttribute("data-rating-value", "4");

    // Repeat-click right half of 4th star toggles 4 -> 3.5
    fireEvent.click(star4, { clientX: 22, detail: 1 });
    expect(group).toHaveAttribute("data-rating-value", "3.5");

    // Left half of 1st star -> 0.5
    fireEvent.click(star1, { clientX: 4, detail: 1 });
    expect(group).toHaveAttribute("data-rating-value", "0.5");
  });

  it("renders half-star glyphs in readonly StarRating and formatted pills in PosterWallGrid & MovieDetailSections", () => {
    const { container } = render(
      <>
        <StarRating value={3.5} readonly />
        <PosterWallGrid
          items={[makeWatchTile({ rating: 4.5 }), makeWatchTile({ watch_id: "w_2", rating: 4 })]}
          onInspectMovie={() => {}}
        />
        <MovieDetailSections
          detail={makeMovieDetail({
            watches: [
              {
                id: "w_1",
                watched_at: "2026-12-20T12:00:00Z",
                rating: 3.5,
                source: "manual",
                would_not_rewatch: false,
                has_exact_date: true,
                watched_with: [],
              },
            ],
          })}
        />
      </>,
    );

    expect(screen.getByRole("img", { name: "Rated 3.5 out of 5 stars" })).toBeInTheDocument();
    expect(container.querySelectorAll(".star-half")).toHaveLength(1);
    expect(screen.getByText("4.5 ★")).toBeInTheDocument();
    expect(screen.getByText("4 ★")).toBeInTheDocument();
    expect(screen.getByText("3.5 ★")).toBeInTheDocument();
  });
});
