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

function makeTile(id: string, title: string, rating: number, watchedAt: string) {
  return {
    watch_id: id,
    entry_id: `ent_${id}`,
    movie_id: `mov_${id}`,
    tmdb_id: Number(id.replace(/\D/g, "")) || 100,
    title,
    year: 2024,
    poster_url: null,
    genre_names: ["Drama"],
    runtime_minutes: 120,
    director: "Director",
    rating,
    watched_at: watchedAt,
    source: "manual",
    watch_number: 1,
    total_watches: 1,
  };
}

describe("Watch Feed Sort Stability (US-0025)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("persists selected sort without re-triggering session boot or resetting to recent", async () => {
    const user = userEvent.setup();
    let getMeCount = 0;
    const requestedSorts: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        getMeCount += 1;
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        const params = new URL(url, "http://localhost").searchParams;
        const sort = params.get("sort") ?? "recent";
        requestedSorts.push(sort);
        const items =
          sort === "rating"
            ? [makeTile("w2", "Highest Film", 5, "2026-01-01T12:00:00Z")]
            : [makeTile("w1", "Recent Film", 3, "2026-12-01T12:00:00Z")];
        return mockJsonResponse({ page: 1, page_size: 12, total: 2, items });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    await screen.findByRole("heading", { name: "Recent Film" });

    const sortSelect = screen.getByLabelText(/Sort by/i);
    await user.selectOptions(sortSelect, "rating");

    await screen.findByRole("heading", { name: "Highest Film" });
    await waitFor(() => expect(requestedSorts).toEqual(["recent", "rating"]));
    expect(getMeCount).toBe(1);
    expect(sortSelect).toHaveValue("rating");
    expect(screen.queryByRole("heading", { name: "Recent Film" })).not.toBeInTheDocument();
  });

  it("ignores stale out-of-order sort responses when a newer sort resolves first", async () => {
    const user = userEvent.setup();
    let resolveDelayedTitle: ((resp: Response) => void) | undefined;

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        const sort = new URL(url, "http://localhost").searchParams.get("sort") ?? "recent";
        if (sort === "title") {
          return new Promise<Response>((resolve) => {
            resolveDelayedTitle = resolve;
          });
        }
        const items =
          sort === "rating"
            ? [makeTile("w2", "Top Rated Winner", 5, "2026-01-01T12:00:00Z")]
            : [makeTile("w1", "Initial Recent", 3, "2026-12-01T12:00:00Z")];
        return mockJsonResponse({ page: 1, page_size: 12, total: 2, items });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    await screen.findByRole("heading", { name: "Initial Recent" });

    const sortSelect = screen.getByLabelText(/Sort by/i);
    await user.selectOptions(sortSelect, "title");
    await user.selectOptions(sortSelect, "rating");

    await screen.findByRole("heading", { name: "Top Rated Winner" });

    // Late stale response resolves after newer request
    resolveDelayedTitle?.(
      new Response(
        JSON.stringify({
          page: 1,
          page_size: 12,
          total: 2,
          items: [makeTile("w3", "Stale Alpha Movie", 2, "2026-02-01T12:00:00Z")],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Top Rated Winner" })).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Stale Alpha Movie" })).not.toBeInTheDocument();
    });
  });
});
