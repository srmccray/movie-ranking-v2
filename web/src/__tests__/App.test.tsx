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

describe("Movie Ranking App", () => {
  beforeEach(() => {
    document.cookie = "csrf_token=csrf_test_123; path=/";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows sign-in CTA when /api/v1/auth/me returns 401", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      mockJsonResponse({ detail: "Missing token" }, 401),
    );
    render(<App />);
    const link = await screen.findByRole("link", { name: /sign in with identity service/i });
    expect(link).toHaveAttribute("href", "/api/v1/auth/login?return_to=/");
  });

  it("renders library, logs a watch with X-CSRF-Token, and switches to analytics", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library?")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          items: [
            {
              id: "ent_1",
              movie_id: "mov_1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              current_rating: 5,
              watch_count: 1,
              first_watched_at: "2026-12-19T12:00:00Z",
              last_watched_at: "2026-12-19T12:00:00Z",
              watches: [
                { id: "w_1", watched_at: "2026-12-19T12:00:00Z", rating: 5, source: "manual" },
              ],
            },
          ],
        });
      }
      if (url.startsWith("/api/v1/movies/search")) {
        return mockJsonResponse({
          query: "Arrival",
          page: 1,
          results: [
            {
              tmdb_id: 329865,
              title: "Arrival",
              year: 2016,
              poster_url: null,
              genre_ids: [18, 878],
              genre_names: ["Drama", "Science Fiction"],
              runtime_minutes: 116,
              vote_average: 7.6,
              library_entry_id: null,
              current_rating: null,
              watch_count: 0,
            },
          ],
        });
      }
      if (url.endsWith("/api/v1/library/watches") && init?.method === "POST") {
        const headers = new Headers(init.headers);
        expect(headers.get("X-CSRF-Token")).toBe("csrf_test_123");
        return mockJsonResponse({ id: "ent_2" }, 201);
      }
      if (url.endsWith("/api/v1/analytics/stats")) {
        return mockJsonResponse({
          unique_movies: 2,
          total_watches: 3,
          total_rewatches: 1,
          average_rating: 4.5,
          total_runtime_minutes: 400,
          longest_streak_days: 2,
        });
      }
      if (url.endsWith("/api/v1/analytics/genres")) {
        return mockJsonResponse({
          genres: [{ genre_id: 878, genre_name: "Science Fiction", watch_count: 3, average_rating: 4.5 }],
        });
      }
      if (url.endsWith("/api/v1/analytics/ratings")) {
        return mockJsonResponse({
          distribution: [1, 2, 3, 4, 5].map((r) => ({ rating: r, count: r === 5 ? 2 : 0 })),
        });
      }
      return mockJsonResponse({}, 404);
    });

    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText(/Dune: Part Two/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /\+ Log Watch/i }));
    await user.type(screen.getByLabelText(/Movie Title/i), "Arrival");
    await user.click(screen.getByRole("button", { name: /^Search$/i }));
    await user.click(await screen.findByRole("button", { name: /Arrival/i }));
    await user.click(screen.getByRole("button", { name: /Save Watch/i }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/library/watches",
        expect.objectContaining({ method: "POST" }),
      ),
    );

    await user.click(screen.getByRole("button", { name: /Analytics/i }));
    expect(await screen.findByText("Unique Movies")).toBeInTheDocument();
    expect(screen.getByText("4.50")).toBeInTheDocument();
  });
});
