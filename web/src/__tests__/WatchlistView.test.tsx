import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { makeWatchTile, makeWatchlistItem, mockJsonResponse, setTestCsrfCookie } from "./testHelpers";

describe("Watchlist Navigation, Contextual Mobile CTA, Composer & Detailed Feed (US-0137)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("navigates to Watchlist, switches mobile BottomNav CTA to + Add, handles Watched guard & On Watchlist merge, and logs watch", async () => {
    const user = userEvent.setup();
    setTestCsrfCookie();

    let watchlistItems = [makeWatchlistItem()];
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const method = (init?.method ?? "GET").toUpperCase();

      if (url === "/api/v1/auth/me") {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches") && method === "GET") {
        return mockJsonResponse({ page: 1, page_size: 12, total: 1, items: [makeWatchTile()] });
      }
      if (url.startsWith("/api/v1/library/watchlist") && method === "GET") {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: watchlistItems.length,
          unwatched_total: watchlistItems.length,
          watched_total: 0,
          items: watchlistItems,
        });
      }
      if (url === "/api/v1/library/vocabulary") {
        return mockJsonResponse({
          tags: [{ value: "sci-fi", count: 1 }],
          watched_with: [{ value: "Alice", count: 1 }],
          watchlist_tags: [{ value: "sci-fi", count: 1 }],
          recommended_by: [{ value: "Alice", count: 1 }],
        });
      }
      if (url.startsWith("/api/v1/movies/search")) {
        return mockJsonResponse({
          query: "inc",
          page: 1,
          results: [
            {
              tmdb_id: 27205,
              title: "Inception",
              year: 2010,
              poster_url: null,
              genre_ids: [878],
              genre_names: ["Science Fiction"],
              runtime_minutes: 148,
              vote_average: 8.4,
              watch_count: 1,
              on_watchlist: false,
            },
            {
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_ids: [878],
              genre_names: ["Science Fiction"],
              runtime_minutes: 166,
              vote_average: 8.2,
              watch_count: 0,
              on_watchlist: true,
              watchlist_id: "wl_1",
            },
          ],
        });
      }
      if (url === "/api/v1/library/watchlist" && method === "POST") {
        const merged = makeWatchlistItem({
          recommended_by: ["Alice", "Bob"],
          tags: ["sci-fi", "imax"],
        });
        watchlistItems = [merged];
        return mockJsonResponse(merged, 200);
      }
      if (url === "/api/v1/library/watchlist/wl_1" && method === "PATCH") {
        const updated = makeWatchlistItem({
          recommended_by: ["Alice", "Bob"],
          tags: ["sci-fi"],
          notes: "Updated cinema note",
        });
        watchlistItems = [updated];
        return mockJsonResponse(updated, 200);
      }
      if (url === "/api/v1/library/watches" && method === "POST") {
        watchlistItems = [];
        return mockJsonResponse({
          id: "ent_new",
          movie_id: "mov_1",
          tmdb_id: 693134,
          title: "Dune: Part Two",
          year: 2024,
          poster_url: null,
          genre_names: ["Science Fiction"],
          current_rating: 5,
          watch_count: 1,
          first_watched_at: "2026-12-27T12:00:00Z",
          last_watched_at: "2026-12-27T12:00:00Z",
          is_favorite: false,
          tags: ["sci-fi"],
          watches: [],
        }, 201);
      }
      return mockJsonResponse({ detail: `Unexpected ${method} ${url}` }, 404);
    });

    render(<App />);
    await screen.findByText("Recently Watched");

    // Mobile BottomNav starts with + Log
    const bottomNav = screen.getByRole("navigation", { name: "Mobile navigation" });
    expect(within(bottomNav).getByRole("button", { name: "+ Log" })).toBeInTheDocument();

    // Switch to Watchlist via TopNavBar
    const topNav = screen.getByRole("navigation", { name: "Primary sections" });
    await user.click(within(topNav).getByRole("button", { name: "Watchlist" }));

    await screen.findByRole("heading", { name: /Recently Added/i });
    expect(within(bottomNav).getByRole("button", { name: "+ Add" })).toBeInTheDocument();
    expect(screen.getByText("👤 Alice")).toBeInTheDocument();
    expect(screen.getByText("#sci-fi")).toBeInTheDocument();

    // Autocomplete shows Watched 1x guard and On Watchlist badge
    const searchInput = screen.getByRole("combobox", { name: "Search movies to add to watchlist" });
    await user.type(searchInput, "inc");
    await screen.findByText("On Watchlist");
    expect(screen.getByText("Watched 1x")).toBeInTheDocument();

    // Selecting already-watched Inception shows guard notice instead of opening modal
    await user.click(screen.getByRole("option", { name: /Inception/i }));
    expect(screen.getByText(/already in your watched library/i)).toBeInTheDocument();

    // Selecting On Watchlist Dune: Part Two opens AddWatchlistModal pre-filled for +1 Recommender merge
    await user.type(searchInput, "dune");
    await user.click(await screen.findByRole("option", { name: /Dune: Part Two/i }));
    await screen.findByText("Already on Watchlist · Merge recommender");
    const recInput = screen.getByLabelText("Recommended by");
    await user.type(recInput, ", Bob");
    await user.click(screen.getByRole("button", { name: "Save to Watchlist" }));

    await waitFor(() => {
      expect(screen.getByText("👤 Bob")).toBeInTheDocument();
    });

    // Inline Edit details link opens inset .enrichment-panel and hides note preview while open
    const editLink = screen.getByRole("button", { name: "Edit details" });
    expect(editLink).toHaveClass("btn-link");
    await user.click(editLink);
    expect(document.querySelector(".enrichment-panel")).toBeInTheDocument();
    const notesBox = screen.getByLabelText("Recommendation notes for Dune: Part Two");
    await user.clear(notesBox);
    await user.type(notesBox, "Updated cinema note");
    await user.click(screen.getByRole("button", { name: "Save Details" }));
    await waitFor(() => expect(screen.getByText("Updated cinema note")).toBeInTheDocument());

    // Tap + Log Watch on the WatchlistCard -> logs watch and refreshes Watchlist
    await user.click(screen.getByRole("button", { name: "+ Log Watch" }));
    await user.click(await screen.findByRole("radio", { name: "5 stars" }));
    await user.click(screen.getByRole("button", { name: "Save Watch" }));

    await waitFor(() => {
      expect(screen.getByText("Your watchlist is empty")).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalled();
  });
});
