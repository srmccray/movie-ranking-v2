import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { WrappedExtraChapterSlide } from "../components/wrapped/WrappedExtraChapters";
import { renderWrappedSummaryPng } from "../utils/wrappedCanvas";
import { mockJsonResponse } from "./testHelpers";

describe("Spotify Wrapped Story Deck & Taint-Safe Canvas Export (US-0032)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("navigates story cards via buttons and keyboard arrows and switches to All-Time", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ sub: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
      }
      if (url.startsWith("/api/v1/analytics/wrapped")) {
        const scope = new URL(url, "http://localhost").searchParams.get("scope") ?? "year";
        return mockJsonResponse({
          selected_year: scope === "all" ? null : 2026,
          scope,
          available_years: [2026, 2025],
          total_watches: scope === "all" ? 10 : 3,
          unique_movies: scope === "all" ? 8 : 3,
          total_rewatches: scope === "all" ? 2 : 0,
          total_runtime_minutes: 360,
          total_hours: 6.0,
          average_rating: 4.5,
          longest_streak_days: 2,
          peak_month: { month: 12, month_name: "December", watch_count: 2 },
          genres: [
            {
              genre_id: 878,
              genre_name: "Science Fiction",
              watch_count: 3,
              average_rating: 4.5,
              representative_title: "Dune: Part Two",
              representative_poster_url: null,
            },
          ],
          archetype: {
            title: "Science Fiction Connoisseur",
            tagline: "Sharp taste.",
          },
          top_directors: [
            {
              name: "Denis Villeneuve",
              watch_count: 3,
              average_rating: 4.5,
              sample_movies: [{ movie_id: "m1", title: "Dune: Part Two", poster_url: null }],
            },
          ],
          top_cast: [
            {
              name: "Zendaya",
              watch_count: 2,
              average_rating: 4.5,
              sample_movies: [{ movie_id: "m1", title: "Dune: Part Two", poster_url: null }],
            },
          ],
          era_span: null,
          biggest_blockbuster: null,
          hidden_gem: null,
          format_breakdown: [],
          podium: [
            {
              movie_id: "m1",
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              rating: 5,
              is_favorite: true,
              watch_count: 2,
            },
          ],
          slides_available: ["opening", "genres", "podium"],
          first_watch: {
            movie_id: "m0",
            title: "Arrival",
            year: 2016,
            poster_url: null,
            watched_date: "2026-01-10",
            rating: 4,
          },
          latest_watch: {
            movie_id: "m1",
            title: "Dune: Part Two",
            year: 2024,
            poster_url: null,
            watched_date: "2026-12-01",
            rating: 5,
          },
          opening_posters: [{ movie_id: "m1", title: "Dune: Part Two", poster_url: null }],
          top_genre_posters: [{ movie_id: "m1", title: "Dune: Part Two", poster_url: null }],
          rhythm: null,
          hits: { five_star_count: 1, hit_rate_pct: 33.3, movies: [{ movie_id: "m1", title: "Dune: Part Two", poster_url: null }] },
          duds: null,
          hot_takes: null,
          crew: null,
          world_passport: null,
        });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    const wrappedBtn = await screen.findAllByRole("button", { name: "Wrapped" });
    await user.click(wrappedBtn[0]);

    expect(await screen.findByText("3 Films")).toBeInTheDocument();
    expect(screen.getByText("First Watch")).toBeInTheDocument();
    expect(screen.getByText("Latest Watch")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Previous slide" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next slide" }));
    expect(screen.getByText("Science Fiction Connoisseur")).toBeInTheDocument();
    expect(screen.getByText("Led by Dune: Part Two")).toBeInTheDocument();
    const triptychCard = document.querySelector(".wrapped-triptych-card.is-pos-0");
    expect(triptychCard?.querySelector(".poster-md")).toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Top Rated Podium")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next slide" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Replay/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Download Summary Card/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Replay/i }));
    expect(screen.getByText("3 Films")).toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Science Fiction Connoisseur")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All-Time" }));
    expect(await screen.findByText("10 Films")).toBeInTheDocument();
  });

  it("falls back to untainted typographic canvas when external poster taints toDataURL", async () => {
    let calls = 0;
    const mockCtx = {
      createLinearGradient: () => ({ addColorStop: () => {} }),
      fillRect: () => {},
      fillText: () => {},
      drawImage: () => {},
      fillStyle: "",
      font: "",
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(mockCtx);
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(() => {
      calls += 1;
      if (calls === 1) {
        throw new DOMException("Tainted canvases may not be exported", "SecurityError");
      }
      return "data:image/png;base64,SAFE_FALLBACK";
    });

    const dataUrl = await renderWrappedSummaryPng({
      selected_year: 2026,
      scope: "year",
      available_years: [2026],
      total_watches: 1,
      unique_movies: 1,
      total_rewatches: 0,
      total_runtime_minutes: 120,
      total_hours: 2.0,
      average_rating: 5.0,
      longest_streak_days: 1,
      peak_month: null,
      genres: [],
      archetype: { title: "Cinema Connoisseur", tagline: "Great taste." },
      top_directors: [],
      top_cast: [],
      era_span: null,
      biggest_blockbuster: null,
      hidden_gem: null,
      format_breakdown: [],
      podium: [
        {
          movie_id: "m1",
          title: "Dune: Part Two",
          year: 2024,
          poster_url: null,
          rating: 5,
          is_favorite: true,
          watch_count: 1,
        },
      ],
      slides_available: ["opening", "podium"],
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
    });

    expect(calls).toBe(2);
    expect(dataUrl).toBe("data:image/png;base64,SAFE_FALLBACK");
  });

  it("renders centered showcase layouts for Hits (count-adaptive) and Hot Takes (Versus grid)", () => {
    const baseReport = {
      selected_year: 2026,
      scope: "year" as const,
      available_years: [2026],
      total_watches: 10,
      unique_movies: 10,
      total_rewatches: 0,
      total_runtime_minutes: 1200,
      total_hours: 20,
      average_rating: 3.5,
      longest_streak_days: 3,
      peak_month: null,
      genres: [],
      archetype: { title: "Explorer", tagline: "Broad taste." },
      top_directors: [],
      top_cast: [],
      era_span: null,
      biggest_blockbuster: null,
      hidden_gem: null,
      format_breakdown: [],
      podium: [],
      slides_available: ["opening", "hits", "hot_takes", "podium"],
      first_watch: null,
      latest_watch: null,
      opening_posters: [],
      top_genre_posters: [],
      rhythm: null,
      hits: {
        five_star_count: 2,
        hit_rate_pct: 20,
        movies: [
          { movie_id: "m1", title: "The Princess Bride", poster_url: null },
          { movie_id: "m2", title: "Obsession", poster_url: null },
        ],
      },
      duds: null,
      hot_takes: {
        persona_title: "Balanced Contrarian",
        mean_delta: -0.3,
        compared_count: 10,
        underrated_gem: { movie_id: "m1", title: "The Princess Bride", year: 1987, poster_url: null, metric_label: "+1.1 ★" },
        hot_take: { movie_id: "m3", title: "Do Not Enter", year: 2024, poster_url: null, metric_label: "-2.1 ★" },
      },
      crew: null,
      world_passport: null,
    };

    const { container, rerender } = render(
      <WrappedExtraChapterSlide slideId="hits" report={baseReport} />,
    );
    expect(container.querySelector(".wrapped-showcase-center")).toBeInTheDocument();
    expect(container.querySelector(".wrapped-showcase-posters.is-count-sm")).toBeInTheDocument();

    rerender(<WrappedExtraChapterSlide slideId="hot_takes" report={baseReport} />);
    expect(container.querySelector(".wrapped-versus-grid")).toBeInTheDocument();
    expect(container.querySelectorAll(".wrapped-versus-card")).toHaveLength(2);
  });

  it("assigns sequential --wd-step-idx across non-zero Viewing Rhythm weekdays", () => {
    const report = {
      selected_year: 2026,
      scope: "year" as const,
      available_years: [2026],
      total_watches: 6,
      unique_movies: 6,
      total_rewatches: 0,
      total_runtime_minutes: 720,
      total_hours: 12,
      average_rating: 4.0,
      longest_streak_days: 2,
      peak_month: null,
      genres: [],
      archetype: { title: "Explorer", tagline: "Broad taste." },
      top_directors: [],
      top_cast: [],
      era_span: null,
      biggest_blockbuster: null,
      hidden_gem: null,
      format_breakdown: [],
      podium: [],
      slides_available: ["opening", "rhythm", "podium"],
      first_watch: null,
      latest_watch: null,
      opening_posters: [],
      top_genre_posters: [],
      rhythm: {
        signature_weekday: "Friday",
        weekday_counts: [0, 2, 0, 1, 3, 0, 0],
        marathon_day: null,
        longest_movie: null,
        shortest_movie: null,
      },
      hits: null,
      duds: null,
      hot_takes: null,
      crew: null,
      world_passport: null,
    };

    const { container } = render(<WrappedExtraChapterSlide slideId="rhythm" report={report} />);
    const cols = Array.from(container.querySelectorAll<HTMLElement>(".wrapped-wd-col"));
    expect(cols).toHaveLength(7);
    const active = cols.filter((el) => el.classList.contains("is-active"));
    expect(active).toHaveLength(3);
    expect(active.map((el) => el.style.getPropertyValue("--wd-step-idx"))).toEqual(["0", "1", "2"]);
    expect(cols[0].style.getPropertyValue("--wd-step-idx")).toBe("");
  });
});
