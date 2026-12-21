import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { GenreRadarChart } from "../components/GenreRadarChart";
import {
  RADAR_CENTER,
  buildRadarAxes,
  createDataPolygon,
  polarToCartesian,
  type GenreDatum,
} from "../utils/genreRadar";

describe("Genre Spiderweb Radar Chart (US-0027)", () => {
  it("pads fewer than 6 genres with default axes and computes polar vertices", () => {
    const input: GenreDatum[] = [
      { genre_id: 878, genre_name: "Science Fiction", watch_count: 10, average_rating: 4.5 },
      { genre_id: 18, genre_name: "Drama", watch_count: 5, average_rating: 4.0 },
    ];
    const axes = buildRadarAxes(input);
    expect(axes).toHaveLength(6);
    expect(axes[0].genre_name).toBe("Science Fiction");

    const topVertex = polarToCartesian(0, 100);
    expect(topVertex.x).toBe(RADAR_CENTER);
    expect(topVertex.y).toBe(RADAR_CENTER - 100);

    const countPoly = createDataPolygon(axes, "count");
    const ratingPoly = createDataPolygon(axes, "rating");
    expect(countPoly).not.toBe(ratingPoly);
  });

  it("toggles between Watch Count and Average Rating modes cleanly", async () => {
    const user = userEvent.setup();
    const genres: GenreDatum[] = [
      { genre_id: 878, genre_name: "Science Fiction", watch_count: 8, average_rating: 4.8 },
      { genre_id: 18, genre_name: "Drama", watch_count: 4, average_rating: 3.5 },
    ];

    const { container } = render(<GenreRadarChart genres={genres} totalWatches={12} />);
    expect(screen.getByRole("heading", { name: "Genre Breakdown" })).toBeInTheDocument();

    const dataPolygon = () => container.querySelector("polygon.genre-radar-data")?.getAttribute("points");
    const initialPoints = dataPolygon();

    const countBtn = screen.getByRole("button", { name: "Watch Count" });
    const ratingBtn = screen.getByRole("button", { name: "Average Rating" });
    expect(countBtn).toHaveAttribute("aria-pressed", "true");
    expect(ratingBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(ratingBtn);
    expect(ratingBtn).toHaveAttribute("aria-pressed", "true");
    expect(countBtn).toHaveAttribute("aria-pressed", "false");
    expect(dataPolygon()).not.toBe(initialPoints);
    expect(screen.getByText(/12 watches · Average Rating/i)).toBeInTheDocument();
  });
});
