import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import {
  createMockApiFetch,
  makeWatchlistItem,
  mockJsonResponse,
  setTestCsrfCookie,
} from "./testHelpers";

describe("Above-the-Fold Composer & Direct Recommender Attribution (US-0149)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  it("surfaces Format, Favorite, and frequent companions above the fold without opening Add details", async () => {
    const user = userEvent.setup();
    const postPayloads: unknown[] = [];

    createMockApiFetch((url, init) => {
      if (url === "/api/v1/library/vocabulary") {
        return mockJsonResponse({
          tags: [],
          watched_with: [
            { value: "Neena", count: 4 },
            { value: "Mom", count: 2 },
          ],
          watchlist_tags: [],
          recommended_by: [],
        });
      }
      if (url.startsWith("/api/v1/movies/search?")) {
        return mockJsonResponse({
          results: [
            {
              tmdb_id: 329865,
              title: "Arrival",
              year: 2016,
              poster_url: null,
              genre_ids: [18],
              genre_names: ["Drama"],
              watch_count: 0,
            },
          ],
        });
      }
      if (url === "/api/v1/library/watches" && init?.method === "POST") {
        postPayloads.push(JSON.parse(String(init.body)));
        return mockJsonResponse(
          {
            id: "ent_2",
            movie_id: "mov_2",
            tmdb_id: 329865,
            title: "Arrival",
            year: 2016,
            poster_url: null,
            genre_names: ["Drama"],
            current_rating: 0.5,
            watch_count: 1,
            first_watched_at: "2026-12-20T12:00:00Z",
            last_watched_at: "2026-12-20T12:00:00Z",
            is_favorite: true,
            tags: [],
            recommended_by: ["Dad"],
            watches: [],
          },
          201,
        );
      }
      return null;
    });

    render(<App />);
    await user.type(await screen.findByRole("combobox", { name: /Search movies to add/i }), "Arrival");
    await user.click(await screen.findByRole("option", { name: /Arrival/i }));

    // Above the fold without clicking "+ Add details"
    expect(screen.getByRole("button", { name: "Theater" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Home" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Airplane" })).toBeVisible();
    expect(screen.getByRole("button", { name: /Mark Favorite/i })).toBeVisible();
    expect(screen.getByRole("button", { name: "👤 Neena" })).toBeVisible();
    expect(screen.getByRole("button", { name: "👤 Mom" })).toBeVisible();

    // Select 0.5-star rating via keyboard ArrowLeft from 1 star or pointer left-half
    const oneStar = screen.getByRole("radio", { name: "1 star" });
    await user.click(oneStar);
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: /Save Watch/i })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Theater" }));
    await user.click(screen.getByRole("button", { name: /Mark Favorite/i }));
    await user.click(screen.getByRole("button", { name: "👤 Neena" }));

    // Expand "+ Add details" to enter Recommended by
    await user.click(screen.getByRole("button", { name: /\+ Add details/i }));
    await user.type(screen.getByLabelText(/Recommended by/i), "Dad");
    await user.click(screen.getByRole("button", { name: /Save Watch/i }));

    await waitFor(() => expect(postPayloads).toHaveLength(1));
    expect(postPayloads[0]).toMatchObject({
      tmdb_id: 329865,
      rating: 0.5,
      watch_format: "theater",
      is_favorite: true,
      watched_with: ["Neena"],
      recommended_by: ["Dad"],
    });
  });

  it("offers 1-tap Watched with recommender chip and pre-fills recommended_by when logging from Watchlist", async () => {
    const user = userEvent.setup();
    const postPayloads: unknown[] = [];

    createMockApiFetch((url, init) => {
      if (url.startsWith("/api/v1/library/watchlist")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          unwatched_total: 1,
          watched_total: 0,
          items: [
            makeWatchlistItem({
              id: "wl_1",
              movie_id: "mov_1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              recommended_by: ["Alice"],
            }),
          ],
        });
      }
      if (url === "/api/v1/library/watches" && init?.method === "POST") {
        postPayloads.push(JSON.parse(String(init.body)));
        return mockJsonResponse(
          {
            id: "ent_1",
            movie_id: "mov_1",
            tmdb_id: 693134,
            title: "Dune: Part Two",
            year: 2024,
            poster_url: null,
            genre_names: ["Science Fiction"],
            current_rating: 4,
            watch_count: 1,
            first_watched_at: "2026-12-20T12:00:00Z",
            last_watched_at: "2026-12-20T12:00:00Z",
            is_favorite: false,
            tags: [],
            recommended_by: ["Alice"],
            watches: [],
          },
          201,
        );
      }
      return null;
    });

    render(<App />);
    const watchlistTabs = await screen.findAllByRole("button", { name: /^Watchlist/i });
    await user.click(watchlistTabs[0]);
    await user.click(await screen.findByRole("button", { name: /\+ Log Watch/i }));

    const carryOverChip = screen.getByRole("button", { name: /\+ 👤 Alice/i });
    expect(carryOverChip).toHaveAttribute("aria-pressed", "false");
    await user.click(carryOverChip);
    expect(screen.getByRole("button", { name: /✓ 👤 Alice/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("radio", { name: "4 stars" }));
    await user.click(screen.getByRole("button", { name: /Save Watch/i }));

    await waitFor(() => expect(postPayloads).toHaveLength(1));
    expect(postPayloads[0]).toMatchObject({
      tmdb_id: 693134,
      rating: 4,
      watched_with: ["Alice"],
      recommended_by: ["Alice"],
    });
  });
});
