import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("Responsive Cinema UI, View Modes & Optimistic Updates (US-0031)", () => {
  beforeEach(() => {
    document.cookie = "csrf_token=csrf_test_123; path=/";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("toggles Detailed Feed <-> Poster Wall and patches inline edits optimistically with rollback", async () => {
    const user = userEvent.setup();
    let listWatchCalls = 0;
    let shouldFailPatch = false;

    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        listWatchCalls += 1;
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          items: [
            {
              watch_id: "w_opt",
              entry_id: "ent_opt",
              movie_id: "mov_opt",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              runtime_minutes: 166,
              director: "Denis Villeneuve",
              rating: 4,
              watched_at: "2026-12-01T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 1,
              is_favorite: false,
              tags: [],
            },
          ],
        });
      }
      if (url === "/api/v1/library/watches/w_opt" && init?.method === "PATCH") {
        if (shouldFailPatch) {
          return mockJsonResponse({ detail: "Server unavailable" }, 500);
        }
        return mockJsonResponse({
          id: "ent_opt",
          movie_id: "mov_opt",
          tmdb_id: 693134,
          title: "Dune: Part Two",
          year: 2024,
          poster_url: null,
          genre_names: ["Science Fiction"],
          current_rating: 5,
          watch_count: 1,
          first_watched_at: "2026-12-01T12:00:00Z",
          last_watched_at: "2026-12-01T12:00:00Z",
          is_favorite: true,
          tags: [],
          watches: [],
        });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    await screen.findByRole("heading", { name: "Dune: Part Two" });
    expect(listWatchCalls).toBe(1);

    // Optimistic favorite update does NOT trigger a full listWatches refetch
    const favBtn = screen.getByRole("button", { name: /Favorite Dune: Part Two/i });
    await user.click(favBtn);
    await waitFor(() => expect(favBtn).toHaveAttribute("aria-pressed", "true"));
    expect(listWatchCalls).toBe(1);

    // Switch to Poster Wall and back to Detailed Feed
    await user.click(screen.getByRole("button", { name: "Poster Wall" }));
    expect(
      screen.getByRole("button", { name: /Inspect details for Dune: Part Two/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Detailed Feed" }));

    // Failed PATCH rolls back optimistic state and renders alert
    shouldFailPatch = true;
    await user.click(screen.getByRole("button", { name: /Favorite Dune: Part Two/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Server unavailable");
    expect(screen.getByRole("button", { name: /Favorite Dune: Part Two/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Idle Delete button uses quiet muted ghost-danger style (US-0035) and Escape cancels Confirm Delete (US-0065)
    const deleteBtn = screen.getByRole("button", { name: /^Delete$/i });
    expect(deleteBtn).toHaveClass("btn-ghost-danger");
    await user.click(deleteBtn);
    expect(screen.getByRole("button", { name: /Confirm Delete/i })).toHaveClass("btn-danger");
    expect(screen.getByRole("button", { name: /^Cancel$/i })).toHaveClass("btn");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: /Confirm Delete/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Delete$/i })).toBeInTheDocument();
  });

  it("opens Log-Watch Modal on movie select and closes cleanly on Escape (US-0035)", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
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
      return mockJsonResponse({}, 404);
    });

    render(<App />);
    const combo = await screen.findByRole("combobox", { name: /Search movies to add/i });
    await user.type(combo, "Arrival");
    await user.click(await screen.findByRole("option", { name: /Arrival/i }));

    const modal = await screen.findByRole("dialog", { name: /Arrival/i });
    expect(modal).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Save Watch/i })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
