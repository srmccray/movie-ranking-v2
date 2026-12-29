import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { GenreRadarChart } from "../components/analytics/GenreRadarChart";
import {
  RADAR_CENTER,
  buildRadarAxes,
  createDataPolygon,
  formatRadarAxisLabel,
  getRadarLabelPosition,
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

  it("renders Sci-Fi outward quadrant label while preserving full Science Fiction accessible names and bar labels", () => {
    expect(formatRadarAxisLabel("Science Fiction")).toBe("Sci-Fi");
    expect(formatRadarAxisLabel("Horror")).toBe("Horror");
    expect(getRadarLabelPosition(0)).toBe("top");
    expect(getRadarLabelPosition(60)).toBe("right");
    expect(getRadarLabelPosition(180)).toBe("bottom");
    expect(getRadarLabelPosition(240)).toBe("left");

    const genres: GenreDatum[] = [
      { genre_id: 27, genre_name: "Horror", watch_count: 49, average_rating: 3.2 },
      { genre_id: 53, genre_name: "Thriller", watch_count: 19, average_rating: 3.3 },
      { genre_id: 9648, genre_name: "Mystery", watch_count: 15, average_rating: 3.3 },
      { genre_id: 35, genre_name: "Comedy", watch_count: 14, average_rating: 2.9 },
      { genre_id: 878, genre_name: "Science Fiction", watch_count: 14, average_rating: 3.4 },
      { genre_id: 28, genre_name: "Action", watch_count: 13, average_rating: 3.2 },
    ];
    const { container } = render(
      <GenreRadarChart genres={genres} totalWatches={66} onSelectGenre={() => {}} />,
    );
    const scifiVertexBtn = container.querySelector(
      '.genre-radar-labels button[aria-label="Inspect Science Fiction films"]',
    );
    expect(scifiVertexBtn).toHaveClass("is-pos-left");
    expect(scifiVertexBtn).toHaveTextContent("Sci-Fi");
    const barLabel = container.querySelector(".genre-bars-list .genre-bar-label");
    expect(barLabel).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Inspect Science Fiction films" })).toHaveLength(2);
  });
});
