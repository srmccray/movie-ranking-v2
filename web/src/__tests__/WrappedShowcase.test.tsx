import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { WrappedResponse } from "../api/client";
import { WrappedExtraChapterSlide } from "../components/wrapped/WrappedExtraChapters";
import { WrappedSlideCard } from "../components/wrapped/WrappedSlideCard";
import { formatLanguageDisplayName, parseHotTakeMetric } from "../utils/wrappedHelpers";

function makeReport(overrides: Partial<WrappedResponse> = {}): WrappedResponse {
  return {
    selected_year: 2026,
    scope: "year",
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
    slides_available: ["opening", "hits", "duds", "hot_takes", "podium"],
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
    ...overrides,
  };
}

describe("Wrapped Showcase Choreography (US-0123)", () => {
  it("parses You vs TMDB hot-take metric labels cleanly", () => {
    expect(parseHotTakeMetric("You 5★ vs TMDB 3.2★ (+1.8)")).toEqual({
      userRating: 5,
      tmdbRating: 3.2,
      delta: 1.8,
    });
    expect(parseHotTakeMetric("You 1★ vs TMDB 3.8★ (-2.8)")).toEqual({
      userRating: 1,
      tmdbRating: 3.8,
      delta: -2.8,
    });
    expect(parseHotTakeMetric("No match")).toBeNull();
  });

  it("renders 5-star ignition crest, gold motes, and hit frames on Hits", () => {
    const { container } = render(
      <WrappedExtraChapterSlide
        slideId="hits"
        report={makeReport({
          hits: {
            five_star_count: 2,
            hit_rate_pct: 20,
            movies: [
              { movie_id: "m1", title: "Dune: Part Two", poster_url: null },
              { movie_id: "m2", title: "Parasite", poster_url: null },
            ],
          },
        })}
      />,
    );
    expect(container.querySelectorAll(".wrapped-star-pip.is-lit")).toHaveLength(5);
    expect(container.querySelectorAll(".wrapped-mote")).toHaveLength(5);
    expect(container.querySelectorAll(".wrapped-poster-grid-item.is-hit")).toHaveLength(2);
  });

  it("renders extinguishing star embers, stamp, and timecode on Duds", () => {
    const { container, rerender } = render(
      <WrappedExtraChapterSlide
        slideId="duds"
        report={makeReport({
          duds: {
            mode: "one_star",
            title: "1-Star Duds",
            count: 2,
            wasted_hours: 3.4,
            one_and_done_count: 1,
            movies: [
              { movie_id: "m1", title: "Bad Cut", poster_url: null },
              { movie_id: "m2", title: "Worse Cut", poster_url: null },
            ],
          },
        })}
      />,
    );
    expect(container.querySelectorAll(".wrapped-star-pip.is-ember")).toHaveLength(1);
    expect(container.querySelectorAll(".wrapped-star-pip.is-extinguished")).toHaveLength(4);
    expect(screen.getByText("1 ★ CUT")).toBeInTheDocument();
    expect(screen.getByText("3.4h lost")).toBeInTheDocument();
    expect(container.querySelectorAll(".wrapped-poster-grid-item.is-dud")).toHaveLength(2);

    rerender(
      <WrappedExtraChapterSlide
        slideId="duds"
        report={makeReport({
          duds: {
            mode: "tough_watches",
            title: "Tough Watches",
            count: 1,
            wasted_hours: 1.5,
            one_and_done_count: 0,
            movies: [{ movie_id: "m3", title: "Slow Film", poster_url: null }],
          },
        })}
      />,
    );
    expect(container.querySelectorAll(".wrapped-star-pip.is-ember")).toHaveLength(2);
    expect(screen.getByText("ROUGH CUT")).toBeInTheDocument();
  });

  it("renders calibration gauge, VS medallion, and You vs TMDB bars on Hot Takes", () => {
    const { container } = render(
      <WrappedExtraChapterSlide
        slideId="hot_takes"
        report={makeReport({
          hot_takes: {
            persona_title: "Tough Critic",
            mean_delta: -0.6,
            compared_count: 8,
            underrated_gem: {
              movie_id: "m1",
              title: "Cult Classic",
              year: 1999,
              poster_url: null,
              metric_label: "You 5★ vs TMDB 3.4★ (+1.6)",
            },
            hot_take: {
              movie_id: "m2",
              title: "Overhyped",
              year: 2024,
              poster_url: null,
              metric_label: "You 2★ vs TMDB 4.1★ (-2.1)",
            },
          },
        })}
      />,
    );
    expect(container.querySelector(".wrapped-cal-gauge")).toBeInTheDocument();
    expect(screen.getByText("VS")).toBeInTheDocument();
    expect(container.querySelectorAll(".wrapped-ht-bars")).toHaveLength(2);
  });

  it("highlights top-billed credits with deferred row-idx poster stacks", () => {
    const { container } = render(
      <WrappedSlideCard
        slideId="credits"
        periodLabel="2026 Wrapped"
        isFinalSlide={false}
        exporting={false}
        downloaded={false}
        onDownload={vi.fn()}
        report={makeReport({
          top_cast: [
            { name: "Zendaya", watch_count: 3, average_rating: 4.5, sample_movies: [] },
            { name: "Oscar Isaac", watch_count: 2, average_rating: 4.0, sample_movies: [] },
          ],
          top_directors: [
            {
              name: "Denis Villeneuve",
              watch_count: 3,
              average_rating: 4.5,
              sample_movies: [{ movie_id: "m1", title: "Dune", poster_url: null }],
            },
            {
              name: "Bong Joon Ho",
              watch_count: 2,
              average_rating: 5.0,
              sample_movies: [{ movie_id: "m2", title: "Parasite", poster_url: null }],
            },
          ],
        })}
      />,
    );
    expect(container.querySelectorAll(".is-top-billed")).toHaveLength(2);
    const stacks = Array.from(container.querySelectorAll<HTMLElement>(".wrapped-mini-stack"));
    expect(stacks.map((s) => s.style.getPropertyValue("--row-idx"))).toEqual(["0", "1"]);
  });

  it("renders Crew split meter, Top Co-Pilot, and centered solo fallback when companions are empty", () => {
    const { container, rerender } = render(
      <WrappedExtraChapterSlide
        slideId="crew"
        report={makeReport({
          crew: {
            top_companion: {
              name: "Neena",
              watch_count: 8,
              average_rating: 4.2,
              sample_movies: [{ movie_id: "m1", title: "Obsession", poster_url: null }],
            },
            companions: [
              {
                name: "Neena",
                watch_count: 8,
                average_rating: 4.2,
                sample_movies: [{ movie_id: "m1", title: "Obsession", poster_url: null }],
              },
            ],
            solo_pct: 20,
            crew_pct: 80,
            top_tags: [{ tag: "cozy", watch_count: 4 }],
          },
        })}
      />,
    );
    expect(container.querySelector(".wrapped-crew-meter")).toBeInTheDocument();
    expect(screen.getByText("Top Co-Pilot")).toBeInTheDocument();
    expect(container.querySelector(".wrapped-vibe-tag.is-top-tag")).toBeInTheDocument();

    rerender(
      <WrappedExtraChapterSlide
        slideId="crew"
        report={makeReport({
          crew: {
            top_companion: null,
            companions: [],
            solo_pct: 100,
            crew_pct: 0,
            top_tags: [{ tag: "midnight", watch_count: 3 }],
          },
        })}
      />,
    );
    expect(container.querySelector(".wrapped-showcase-center")).toBeInTheDocument();
    expect(container.querySelector(".wrapped-cast-grid")).not.toBeInTheDocument();
  });

  it("integrates World Passport inside Eras with non-distorting SVG line and upgrades Podium finale", () => {
    expect(formatLanguageDisplayName("ja")).toBe("Japanese");

    const { container, rerender } = render(
      <WrappedSlideCard
        slideId="eras"
        periodLabel="2026 Wrapped"
        isFinalSlide={false}
        exporting={false}
        downloaded={false}
        onDownload={vi.fn()}
        report={makeReport({
          era_span: {
            oldest_year: 1979,
            oldest_title: "Alien",
            oldest_poster_url: null,
            newest_year: 2024,
            newest_title: "Dune: Part Two",
            newest_poster_url: null,
          },
          format_breakdown: [
            { watch_format: "home", count: 8 },
            { watch_format: "theater", count: 2 },
          ],
          world_passport: {
            language_count: 2,
            non_english_pct: 40,
            top_languages: [
              { language: "en", watch_count: 6, share_pct: 60 },
              { language: "ja", watch_count: 4, share_pct: 40 },
            ],
          },
        })}
      />,
    );
    expect(container.querySelector(".wrapped-chapter-split .wrapped-passport-stamp")).toBeInTheDocument();
    expect(screen.getByText(/Japanese · 40%/)).toBeInTheDocument();
    expect(screen.getByText("45 yr span")).toBeInTheDocument();
    expect(container.querySelector('.wrapped-era-line[pathLength="1"]')).toBeInTheDocument();
    expect(container.querySelectorAll(".wrapped-format-row")).toHaveLength(2);

    rerender(
      <WrappedSlideCard
        slideId="podium"
        periodLabel="2026 Wrapped"
        isFinalSlide
        exporting={false}
        downloaded={false}
        onDownload={vi.fn()}
        report={makeReport({
          podium: [
            { movie_id: "m1", title: "Winner", year: 2024, poster_url: null, rating: 5, is_favorite: true, watch_count: 3 },
            { movie_id: "m2", title: "Runner Up", year: 2023, poster_url: null, rating: 5, is_favorite: false, watch_count: 1 },
            { movie_id: "m3", title: "Third Place", year: 2022, poster_url: null, rating: 4, is_favorite: false, watch_count: 1 },
          ],
        })}
      />,
    );
    expect(screen.getByText("♛ #1")).toBeInTheDocument();
    expect(container.querySelector(".wrapped-podium-starburst")).toBeInTheDocument();
    expect(screen.getByText(/3×/)).toBeInTheDocument();
    expect(container.querySelector(".wrapped-share-bar.is-podium-share")).toBeInTheDocument();
  });
});
