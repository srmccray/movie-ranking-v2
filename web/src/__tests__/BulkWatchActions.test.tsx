import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("Compact List Multi-Select & Sticky Bulk Action Bar (TASK-0056)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("selects multiple rows, invokes bulk PATCH, and updates tiles in place", async () => {
    const user = userEvent.setup();
    const bulkCalls: Array<Record<string, unknown>> = [];

    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 2,
          items: [
            {
              watch_id: "w1",
              entry_id: "e1",
              movie_id: "m1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              runtime_minutes: 166,
              director: "Denis Villeneuve",
              rating: 5,
              watched_at: "2026-12-01T12:00:00Z",
              watch_number: 1,
              watch_format: "home",
              notes: null,
              would_not_rewatch: false,
              is_favorite: false,
              tags: [],
              watched_with: [],
            },
            {
              watch_id: "w2",
              entry_id: "e2",
              movie_id: "m2",
              tmdb_id: 329865,
              title: "Arrival",
              year: 2016,
              poster_url: null,
              genre_names: ["Science Fiction"],
              runtime_minutes: 116,
              director: "Denis Villeneuve",
              rating: 4,
              watched_at: "2026-11-20T12:00:00Z",
              watch_number: 1,
              watch_format: "home",
              notes: null,
              would_not_rewatch: false,
              is_favorite: false,
              tags: [],
              watched_with: [],
            },
          ],
        });
      }
      if (url.endsWith("/api/v1/library/watches/bulk") && method === "PATCH") {
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        bulkCalls.push(body);
        return mockJsonResponse({
          updated_count: 2,
          updated_watch_ids: ["w1", "w2"],
          entries: [
            {
              id: "e1",
              movie_id: "m1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              current_rating: 5,
              watch_count: 1,
              first_watched_at: "2026-12-01T12:00:00Z",
              last_watched_at: "2026-12-01T12:00:00Z",
              is_favorite: true,
              tags: ["imax"],
              watches: [
                {
                  id: "w1",
                  watched_at: "2026-12-01T12:00:00Z",
                  rating: 5,
                  source: "manual",
                  notes: null,
                  would_not_rewatch: false,
                  watch_format: "theater",
                  watched_with: ["Alice"],
                },
              ],
            },
            {
              id: "e2",
              movie_id: "m2",
              tmdb_id: 329865,
              title: "Arrival",
              year: 2016,
              poster_url: null,
              current_rating: 4,
              watch_count: 1,
              first_watched_at: "2026-11-20T12:00:00Z",
              last_watched_at: "2026-11-20T12:00:00Z",
              is_favorite: true,
              tags: ["imax"],
              watches: [
                {
                  id: "w2",
                  watched_at: "2026-11-20T12:00:00Z",
                  rating: 4,
                  source: "manual",
                  notes: null,
                  would_not_rewatch: false,
                  watch_format: "theater",
                  watched_with: ["Alice"],
                },
              ],
            },
          ],
        });
      }
      return mockJsonResponse({}, 200);
    });

    render(<App />);
    expect(await screen.findByText("Dune: Part Two")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Compact List" }));

    await user.click(screen.getByLabelText(/Select all loaded/i));
    expect(screen.getByText("2 selected")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Theater" }));
    await waitFor(() => expect(bulkCalls).toHaveLength(1));
    expect(bulkCalls[0]).toEqual({ watch_ids: ["w1", "w2"], watch_format: "theater" });
    expect(await screen.findAllByText("#imax")).toHaveLength(2);
  });
});
