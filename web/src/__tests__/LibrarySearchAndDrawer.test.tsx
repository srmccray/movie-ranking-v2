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

describe("Watched Library Search, Filters & Rewatch Picker (US-0028)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("filters watched library, handles empty filter state, and picks a random rewatch", async () => {
    const user = userEvent.setup();
    const duneTile = {
      watch_id: "w_1",
      entry_id: "ent_1",
      movie_id: "mov_1",
      tmdb_id: 693134,
      title: "Dune: Part Two",
      year: 2024,
      poster_url: null,
      genre_names: ["Science Fiction"],
      runtime_minutes: 166,
      director: "Denis Villeneuve",
      rating: 5,
      watched_at: "2026-12-01T12:00:00Z",
      source: "manual",
      watch_number: 1,
      total_watches: 1,
    };

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        const params = new URL(url, "http://localhost").searchParams;
        const q = (params.get("q") ?? "").toLowerCase();
        if (q === "nomatch") {
          return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
        }
        return mockJsonResponse({ page: 1, page_size: 12, total: 1, items: [duneTile] });
      }
      if (url.startsWith("/api/v1/library/rewatch-pick")) {
        return mockJsonResponse({
          id: "ent_1",
          movie_id: "mov_1",
          tmdb_id: 693134,
          title: "Dune: Part Two",
          year: 2024,
          poster_url: null,
          genre_names: ["Science Fiction"],
          current_rating: 5,
          watch_count: 1,
          first_watched_at: "2026-12-01T12:00:00Z",
          last_watched_at: "2026-12-01T12:00:00Z",
          watches: [],
        });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    await screen.findByRole("heading", { name: "Dune: Part Two" });

    // Pick a rewatch
    await user.click(screen.getByRole("button", { name: /Pick a Rewatch/i }));
    expect(await screen.findByText(/Tonight's Rewatch Pick:/i)).toBeInTheDocument();

    // Quick chips + slide-over Filters flyout + removable active filter pills (US-0039 / US-0070)
    const filtersBtn = screen.getByRole("button", { name: /^Filters$/i });
    await user.click(filtersBtn);
    const filterDialog = await screen.findByRole("dialog", { name: /Filter Watched Library/i });
    expect(document.body.style.overflow).toBe("hidden");
    expect(filterDialog).toHaveClass("drawer-panel", "filter-flyout-panel");
    expect(filterDialog.querySelector(".filter-flyout-body")).toBeInTheDocument();
    expect(filterDialog.querySelector(".filter-flyout-footer")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Science Fiction" }));
    await user.click(screen.getByRole("button", { name: /Show Results/i }));
    expect(screen.queryByRole("dialog", { name: /Filter Watched Library/i })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(filtersBtn).toHaveFocus();
    expect(screen.getByText("Genre: Science Fiction")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Remove Science Fiction filter/i }));
    expect(screen.queryByText("Genre: Science Fiction")).not.toBeInTheDocument();

    // Filter to empty state -> Clear filters restores
    const filterInput = screen.getByRole("searchbox", { name: /Search watched library/i });
    await user.type(filterInput, "nomatch");
    await screen.findByText(/No watched movies match your filters/i);

    await user.click(screen.getAllByRole("button", { name: /Clear filters/i })[0]);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Dune: Part Two" })).toBeInTheDocument(),
    );
  });

  it("opens DB-first movie detail drawer, memoizes per session, and restores focus on Escape (US-0029)", async () => {
    const user = userEvent.setup();
    let detailFetchCount = 0;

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
          items: [
            {
              watch_id: "w_memo",
              entry_id: "ent_memo",
              movie_id: "mov_memo",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              runtime_minutes: 166,
              director: "Denis Villeneuve",
              rating: 5,
              watched_at: "2026-12-01T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 1,
            },
          ],
        });
      }
      if (url.endsWith("/api/v1/library/movies/mov_memo")) {
        detailFetchCount += 1;
        return mockJsonResponse({
          movie_id: "mov_memo",
          entry_id: "ent_memo",
          tmdb_id: 693134,
          title: "Dune: Part Two",
          year: 2024,
          release_date: "2024-03-01",
          poster_url: null,
          backdrop_url: null,
          tagline: "Long live the fighters.",
          overview: "Paul Atreides unites with the Fremen.",
          genre_names: ["Science Fiction"],
          runtime_minutes: 166,
          director: "Denis Villeneuve",
          top_cast: ["Timothee Chalamet", "Zendaya"],
          vote_average: 8.2,
          vote_count: 5800,
          budget: 190000000,
          revenue: 714000000,
          imdb_id: "tt15239678",
          imdb_url: "https://www.imdb.com/title/tt15239678/",
          original_language: "en",
          current_rating: 5,
          watch_count: 1,
          first_watched_at: "2026-12-01T12:00:00Z",
          last_watched_at: "2026-12-01T12:00:00Z",
          watches: [
            {
              id: "w_memo",
              watched_at: "2026-12-01T12:00:00Z",
              rating: 5,
              source: "manual",
            },
          ],
        });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    const titleTrigger = await screen.findByRole("button", { name: "Dune: Part Two" });
    await user.click(titleTrigger);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Long live the fighters.");
    expect(dialog).toHaveTextContent("Paul Atreides unites with the Fremen.");
    expect(dialog).toHaveTextContent("Timothee Chalamet");
    expect(screen.getByRole("link", { name: /View on IMDb/i })).toHaveAttribute(
      "href",
      "https://www.imdb.com/title/tt15239678/",
    );
    expect(detailFetchCount).toBe(1);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(titleTrigger).toHaveFocus();

    // Re-opening uses session memoization without calling fetch again
    await user.click(titleTrigger);
    await screen.findByRole("dialog");
    expect(detailFetchCount).toBe(1);
  });

  it("filters watched library by Viewing Format SVG chips and renders active format pill (US-0066)", async () => {
    const user = userEvent.setup();
    const calls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      calls.push(url);
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.endsWith("/api/v1/library/vocabulary")) {
        return mockJsonResponse({ tags: [], watched_with: [] });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          items: [
            {
              watch_id: "w_fmt",
              entry_id: "ent_fmt",
              movie_id: "mov_fmt",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              runtime_minutes: 166,
              director: "Denis Villeneuve",
              rating: 5,
              watched_at: "2026-12-01T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 1,
              watch_format: "theater",
            },
          ],
        });
      }
      return mockJsonResponse({});
    });

    render(<App />);
    await screen.findByRole("heading", { name: "Dune: Part Two" });

    await user.click(screen.getByRole("button", { name: /^Filters$/i }));
    const theaterChip = screen.getByRole("button", { name: "Theater" });
    expect(theaterChip.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await user.click(theaterChip);
    await user.click(screen.getByRole("button", { name: /Show Results/i }));

    await waitFor(() =>
      expect(
        calls.some((u) => u.includes("/api/v1/library/watches?") && u.includes("watch_format=theater")),
      ).toBe(true),
    );
    expect(screen.getByText("Format: Theater")).toBeInTheDocument();
  });
});
