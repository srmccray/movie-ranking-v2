import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WatchlistView } from "../components/WatchlistView";
import { makeWatchlistItem, mockJsonResponse, setTestCsrfCookie } from "./testHelpers";

describe("Watchlist Compact List, Bulk Bar, Poster Wall & MovieDetailDrawer Provenance (US-0139)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("supports Compact List inline quick-edit, bulk enrichment/delete, Poster Wall badges, and MovieDetailDrawer provenance", async () => {
    const user = userEvent.setup();
    setTestCsrfCookie();

    const unwatchedItem = makeWatchlistItem({
      id: "wl_1",
      movie_id: "mov_1",
      tmdb_id: 693134,
      title: "Dune: Part Two",
      year: 2024,
      recommended_at: "2026-12-10T12:00:00Z",
      recommended_by: ["Maya"],
      tags: ["imax"],
      notes: "See in 70mm",
      is_watched: false,
      watch_count: 0,
      current_rating: null,
    });
    const watchedItem = makeWatchlistItem({
      id: "wl_2",
      movie_id: "mov_2",
      tmdb_id: 872585,
      title: "Oppenheimer",
      year: 2023,
      recommended_at: "2026-11-01T12:00:00Z",
      recommended_by: ["Sam"],
      tags: ["biopic"],
      notes: "Great score",
      is_watched: true,
      watch_count: 1,
      current_rating: 9,
      is_favorite: false,
    });

    const bulkCalls: unknown[] = [];
    const patchCalls: unknown[] = [];
    const onRefresh = vi.fn().mockResolvedValue(undefined);
    const onBulkPatchWatchlist = vi.fn().mockImplementation(async (payload) => {
      bulkCalls.push(payload);
    });

    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const method = (init?.method ?? "GET").toUpperCase();

      if (url === `/api/v1/library/watchlist/${unwatchedItem.id}` && method === "PATCH") {
        patchCalls.push(JSON.parse(String(init?.body ?? "{}")));
        return mockJsonResponse({ ...unwatchedItem, notes: "Updated 70mm note" });
      }
      if (url === `/api/v1/library/movies/${unwatchedItem.movie_id}` && method === "GET") {
        return mockJsonResponse({
          movie_id: unwatchedItem.movie_id,
          tmdb_id: unwatchedItem.tmdb_id,
          title: unwatchedItem.title,
          year: unwatchedItem.year,
          poster_url: null,
          backdrop_url: null,
          tagline: null,
          overview: "Paul Atreides unites with Chani.",
          genre_names: ["Science Fiction"],
          runtime_minutes: 166,
          original_language: "en",
          director: "Denis Villeneuve",
          top_cast: ["Timothée Chalamet"],
          imdb_url: null,
          budget: null,
          revenue: null,
          vote_average: 8.3,
          vote_count: 4200,
          current_rating: null,
          watch_count: 0,
          is_favorite: false,
          tags: [],
          watches: [],
          watchlist_id: unwatchedItem.id,
          recommended_at: unwatchedItem.recommended_at,
          recommended_by: unwatchedItem.recommended_by,
          recommendation_notes: unwatchedItem.notes,
          recommendation_tags: unwatchedItem.tags,
        });
      }
      if (url === `/api/v1/library/movies/${watchedItem.movie_id}` && method === "GET") {
        return mockJsonResponse({
          movie_id: watchedItem.movie_id,
          tmdb_id: watchedItem.tmdb_id,
          title: watchedItem.title,
          year: watchedItem.year,
          poster_url: null,
          backdrop_url: null,
          tagline: null,
          overview: "The story of J. Robert Oppenheimer.",
          genre_names: ["Drama"],
          runtime_minutes: 180,
          original_language: "en",
          director: "Christopher Nolan",
          top_cast: ["Cillian Murphy"],
          imdb_url: null,
          budget: null,
          revenue: null,
          vote_average: 8.1,
          vote_count: 8500,
          current_rating: 9,
          watch_count: 1,
          is_favorite: false,
          tags: ["biopic"],
          watches: [
            {
              id: "w_1",
              rating: 9,
              watched_at: "2026-12-01T20:00:00Z",
              watch_format: "theater",
              would_not_rewatch: false,
              watched_with: [],
              tags: ["biopic"],
              notes: "Loud IMAX!",
              is_favorite: false,
            },
          ],
          watchlist_id: watchedItem.id,
          recommended_at: watchedItem.recommended_at,
          recommended_by: watchedItem.recommended_by,
          recommendation_notes: watchedItem.notes,
          recommendation_tags: watchedItem.tags,
        });
      }
      return mockJsonResponse({}, 404);
    });

    render(
      <WatchlistView
        pageData={{
          page: 1,
          page_size: 12,
          total: 2,
          unwatched_total: 1,
          watched_total: 1,
          items: [unwatchedItem, watchedItem],
        }}
        loading={false}
        sort="recent"
        filters={{ status: "all" }}
        hasActiveFilters
        onSortChange={vi.fn()}
        onRefresh={onRefresh}
        onBulkPatchWatchlist={onBulkPatchWatchlist}
      />,
    );

    // Switch to Compact List -> horizontal rows matching Movies CompactWatchRow
    await user.click(screen.getByRole("button", { name: "Compact List" }));
    const compactList = screen.getByRole("list", { name: "Compact watchlist" });
    expect(compactList).toHaveClass("compact-watch-list");
    expect(within(compactList).getByText("Dune: Part Two")).toBeInTheDocument();

    // Inline quick edit on first row via Details accordion
    const rows = within(compactList).getAllByRole("listitem");
    expect(rows[0]).toHaveClass("compact-watch-row", "card");
    await user.click(within(rows[0]).getByRole("button", { name: "Edit details for Dune: Part Two" }));
    const notesInput = screen.getByLabelText("Recommendation notes for Dune: Part Two");
    await user.clear(notesInput);
    await user.type(notesInput, "Updated 70mm note");
    await user.click(within(rows[0]).getByRole("button", { name: "Save Details" }));
    await waitFor(() => expect(patchCalls).toHaveLength(1));

    // Bulk select both and add recommender
    await user.click(screen.getByLabelText("Select all visible watchlist items"));
    const bulkBar = screen.getByRole("region", { name: "Bulk watchlist actions" });
    expect(within(bulkBar).getByText("2 selected")).toBeInTheDocument();

    await user.type(within(bulkBar).getByLabelText("Bulk add recommender"), "Jordan");
    await user.click(within(bulkBar).getByRole("button", { name: "Add Person" }));
    await waitFor(() =>
      expect(bulkCalls[0]).toEqual({
        watchlist_ids: ["wl_1", "wl_2"],
        add_recommended_by: ["Jordan"],
        delete: false,
      }),
    );

    // Re-select and bulk remove
    await user.click(screen.getByLabelText("Select all visible watchlist items"));
    await user.click(screen.getByRole("button", { name: "Remove Selected" }));
    await user.click(screen.getByRole("button", { name: "Confirm Remove" }));
    await waitFor(() =>
      expect(bulkCalls[1]).toEqual({
        watchlist_ids: ["wl_1", "wl_2"],
        delete: true,
      }),
    );

    // Switch to Poster Wall: clean unwatched posters (no On Watchlist overlay) and rating pill on watched
    await user.click(screen.getByRole("button", { name: "Poster Wall" }));
    const wall = screen.getByLabelText("Watchlist poster wall");
    expect(within(wall).queryByText("On Watchlist")).not.toBeInTheDocument();
    expect(within(wall).getByText("9 ★")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Inspect Dune: Part Two (2024)" }));
    const drawer = await screen.findByRole("dialog", { name: "Dune: Part Two (2024)" });
    expect(within(drawer).getByText("Recommendation")).toBeInTheDocument();
    expect(within(drawer).getByText(/Maya/)).toBeInTheDocument();
    expect(within(drawer).getByText(/2026-12-10/)).toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: "+ Log Watch" })).toBeInTheDocument();
    expect(within(drawer).queryByRole("button", { name: /Favorite/i })).not.toBeInTheDocument();
    await user.click(within(drawer).getByRole("button", { name: "Close movie details" }));

    // Inspect watched item -> + Log Rewatch, Favorite, Recommendation & Watch History
    await user.click(screen.getByRole("button", { name: "Inspect Oppenheimer (2023)" }));
    const watchedDrawer = await screen.findByRole("dialog", { name: "Oppenheimer (2023)" });
    expect(within(watchedDrawer).getByRole("button", { name: "+ Log Rewatch" })).toBeInTheDocument();
    expect(within(watchedDrawer).getByRole("button", { name: "Favorite Oppenheimer" })).toBeInTheDocument();
    expect(within(watchedDrawer).getByText("Recommendation")).toBeInTheDocument();
    expect(within(watchedDrawer).getByText("Watch History (1)")).toBeInTheDocument();
  });
});
