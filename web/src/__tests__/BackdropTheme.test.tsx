import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import {
  BACKDROP_SNAPSHOT_KEY,
  BACKDROP_STORAGE_KEY,
  initBackdropBeforeRender,
  resolveGenreMood,
} from "../hooks/useBackdropTheme";
import {
  createMockApiFetch,
  installLocalStorageMock,
  makeWatchTile,
  mockJsonResponse,
} from "./testHelpers";

describe("Ambient Background Theme System (TASK-0064)", () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defaults to genre_aura and resolves genre mood with minimal fallback", () => {
    expect(initBackdropBeforeRender()).toBe("genre_aura");
    expect(document.documentElement.dataset.backdrop).toBe("genre_aura");
    expect(resolveGenreMood([])).toBe("minimal");
    expect(
      resolveGenreMood([
        makeWatchTile({
          title: "Alien",
          year: 1979,
          genre_names: ["Horror", "Science Fiction"],
          runtime_minutes: 117,
          director: "Ridley Scott",
        }),
      ]),
    ).toBe("horror_thriller");
  });

  it("switches backdrops in Account menu, retains snapshot across filters, and clears snapshot on sign-out", async () => {
    const user = userEvent.setup();
    createMockApiFetch(undefined, {
      watches: [
        makeWatchTile({
          poster_url: "https://image.tmdb.org/t/p/w342/dune.jpg",
        }),
      ],
    });

    render(<App />);
    expect(await screen.findByText("Dune: Part Two")).toBeInTheDocument();
    await waitFor(() =>
      expect(window.localStorage.getItem(BACKDROP_SNAPSHOT_KEY)).toContain("scifi_action"),
    );

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    expect(screen.getByRole("group", { name: "Background atmosphere" })).toBeInTheDocument();

    for (const [label, key, expectsVignette] of [
      ["Latest Watch", "latest_poster", true],
      ["Poster Mosaic", "poster_mosaic", true],
      ["Velvet Cinema", "velvet_cinema", false],
      ["Obsidian Minimal", "minimal", false],
      ["Genre Aura", "genre_aura", false],
    ] as const) {
      await user.click(screen.getByRole("button", { name: label }));
      expect(window.localStorage.getItem(BACKDROP_STORAGE_KEY)).toBe(key);
      expect(document.documentElement.dataset.backdrop).toBe(key);
      const vignette = document.querySelector(".ambient-vignette");
      if (expectsVignette) {
        expect(vignette).toBeInTheDocument();
      } else {
        expect(vignette).not.toBeInTheDocument();
      }
    }

    await user.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(window.localStorage.getItem(BACKDROP_SNAPSHOT_KEY)).toBeNull());
  });

  it("keeps AmbientBackdrop mounted on the Wrapped tab for Poster Mosaic and Latest Watch", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          items: [makeWatchTile({ poster_url: "https://image.tmdb.org/t/p/w342/dune.jpg" })],
        });
      }
      if (url.startsWith("/api/v1/analytics/wrapped")) {
        return mockJsonResponse({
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
          archetype: { title: "Explorer", tagline: "Broad taste." },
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
      }
      return mockJsonResponse({ detail: "Not found" }, 404);
    });

    render(<App />);
    expect(await screen.findByText("Dune: Part Two")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(screen.getByRole("button", { name: "Poster Mosaic" }));
    await user.click(screen.getAllByRole("button", { name: "Wrapped" })[0]);

    expect(await screen.findByText("1 Films")).toBeInTheDocument();
    expect(document.querySelector(".ambient-backdrop.is-poster_mosaic")).toBeInTheDocument();
    expect(document.querySelector(".ambient-mosaic-grid")).toBeInTheDocument();
    expect(document.querySelector(".ambient-vignette")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(screen.getByRole("button", { name: "Latest Watch" }));
    expect(document.querySelector(".ambient-backdrop.is-latest_poster")).toBeInTheDocument();
    expect(document.querySelector(".ambient-latest-img")).toBeInTheDocument();
    expect(document.querySelector(".ambient-vignette")).toBeInTheDocument();
  });
});
