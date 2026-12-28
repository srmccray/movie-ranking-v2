import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import {
  createMockApiFetch,
  makeMovieDetail,
  makeWatchTile,
  mockJsonResponse,
  setTestCsrfCookie,
} from "./testHelpers";

describe("Active MovieDetailDrawer Watch Editing & Deep-Link Pills (US-0152)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("edits and deletes individual watch rows directly inside MovieDetailDrawer", async () => {
    const user = userEvent.setup();
    const patchCalls: Array<{ url: string; body: Record<string, unknown> }> = [];
    const deleteCalls: string[] = [];

    createMockApiFetch(
      (url, init) => {
        if (url === "/api/v1/library/movies/mov_1") {
          return mockJsonResponse(
            makeMovieDetail({
              movie_id: "mov_1",
              watch_count: 1,
              tags: ["sci-fi"],
              watches: [
                {
                  id: "w_1",
                  watched_at: "2026-12-01T12:00:00Z",
                  rating: 4,
                  source: "manual",
                  notes: "Initial note",
                  would_not_rewatch: false,
                  watch_format: "theater",
                  watch_platform: "IMAX",
                  standout_aspects: ["visuals"],
                  has_exact_date: true,
                  watched_with: ["Alice"],
                },
              ],
            }),
          );
        }
        if (url === "/api/v1/library/watches/w_1" && init?.method === "PATCH") {
          patchCalls.push({
            url,
            body: JSON.parse(String(init.body)) as Record<string, unknown>,
          });
          return mockJsonResponse({
            id: "ent_1",
            movie_id: "mov_1",
            tmdb_id: 693134,
            title: "Dune: Part Two",
            year: 2024,
            poster_url: null,
            genre_names: ["Science Fiction"],
            current_rating: 4.5,
            watch_count: 1,
            first_watched_at: "2026-12-01T12:00:00Z",
            last_watched_at: "2026-12-01T12:00:00Z",
            is_favorite: true,
            tags: ["sci-fi"],
            recommended_by: [],
            watches: [],
          });
        }
        if (url === "/api/v1/library/watches/w_1" && init?.method === "DELETE") {
          deleteCalls.push(url);
          return Promise.resolve(new Response(null, { status: 204 }));
        }
        return null;
      },
      { watches: [makeWatchTile({ movie_id: "mov_1", tags: ["sci-fi"], watched_with: ["Alice"] })] },
    );

    render(<App />);
    await user.click(await screen.findByRole("button", { name: /Inspect details for Dune: Part Two/i }));
    await user.click(await screen.findByRole("button", { name: /Edit Watch #1/i }));

    const drawer = screen.getByRole("dialog");
    await user.click(
      within(within(drawer).getByRole("radiogroup", { name: "Rating for Watch #1" })).getByRole(
        "radio",
        { name: "5 stars" },
      ),
    );
    const notesInput = within(drawer).getByPlaceholderText(/Optional thoughts on this viewing/i);
    await user.clear(notesInput);
    await user.type(notesInput, "Updated in drawer");
    await user.click(within(drawer).getByRole("button", { name: /Save Changes/i }));

    await waitFor(() => expect(patchCalls).toHaveLength(1));
    expect(patchCalls[0].body).toMatchObject({
      rating: 5,
      notes: "Updated in drawer",
      watch_platform: "IMAX",
    });

    await user.click(within(drawer).getByRole("button", { name: /^Delete$/i }));
    await user.click(within(drawer).getByRole("button", { name: /^Confirm Delete$/i }));
    await waitFor(() => expect(deleteCalls).toEqual(["/api/v1/library/watches/w_1"]));
  });

  it("deep-links Director, Cast, Genre, Tag, Companion, and Recommender pills from MovieDetailDrawer", async () => {
    const user = userEvent.setup();
    const watchRequests: string[] = [];
    const watchlistRequests: string[] = [];

    createMockApiFetch(
      (url) => {
        if (url.startsWith("/api/v1/library/watches?")) {
          watchRequests.push(url);
        }
        if (url.startsWith("/api/v1/library/watchlist?")) {
          watchlistRequests.push(url);
          return mockJsonResponse({
            page: 1,
            page_size: 12,
            total: 0,
            unwatched_total: 0,
            watched_total: 0,
            items: [],
          });
        }
        if (url === "/api/v1/library/movies/mov_deep") {
          return mockJsonResponse(
            makeMovieDetail({
              movie_id: "mov_deep",
              director: "Denis Villeneuve",
              top_cast: ["Zendaya"],
              genre_names: ["Science Fiction"],
              tags: ["sci-fi"],
              watchlist_id: "wl_1",
              recommended_by: ["Neena"],
              watches: [
                {
                  id: "w_1",
                  watched_at: "2026-12-01T12:00:00Z",
                  rating: 5,
                  source: "manual",
                  would_not_rewatch: false,
                  has_exact_date: true,
                  watched_with: ["Alice"],
                },
              ],
            }),
          );
        }
        return null;
      },
      { watches: [makeWatchTile({ movie_id: "mov_deep", tags: ["sci-fi"], watched_with: ["Alice"] })] },
    );

    async function openDrawer() {
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      const btn = await screen.findByRole("button", { name: /Inspect details for Dune: Part Two/i });
      await user.click(btn);
      await screen.findByRole("dialog");
    }

    render(<App />);
    await openDrawer();
    await user.click(await screen.findByRole("button", { name: /Filter movies by director Denis Villeneuve/i }));
    await waitFor(() =>
      expect(watchRequests.some((u) => u.includes("q=Denis+Villeneuve"))).toBe(true),
    );

    await openDrawer();
    await user.click(await screen.findByRole("button", { name: /Filter movies by cast Zendaya/i }));
    await waitFor(() => expect(watchRequests.some((u) => u.includes("q=Zendaya"))).toBe(true));

    await openDrawer();
    await user.click(await screen.findByRole("button", { name: /Filter movies by genre Science Fiction/i }));
    await waitFor(() => expect(watchRequests.some((u) => u.includes("genre_id=878"))).toBe(true));

    await openDrawer();
    await user.click(await screen.findByRole("button", { name: /Filter movies by tag #sci-fi/i }));
    await waitFor(() => expect(watchRequests.some((u) => u.includes("tag=sci-fi"))).toBe(true));

    await openDrawer();
    await user.click(await screen.findByRole("button", { name: /Filter movies with Alice/i }));
    await waitFor(() => expect(watchRequests.some((u) => u.includes("watched_with=Alice"))).toBe(true));

    await openDrawer();
    await user.click(await screen.findByRole("button", { name: /Filter watchlist by recommender Neena/i }));
    await waitFor(() =>
      expect(watchlistRequests.some((u) => u.includes("recommended_by=Neena"))).toBe(true),
    );
  });
});
