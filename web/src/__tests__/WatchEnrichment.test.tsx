import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { sortPillsAlphabetically } from "../components/WatchEnrichmentFields";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("Low-Friction Watch Enrichment, Tags & Favorites (US-0030)", () => {
  beforeEach(() => {
    document.cookie = "csrf_token=csrf_test_123; path=/";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("preserves 2-tap quick-add and supports progressive-disclosure enrichment + inline favorite", async () => {
    const user = userEvent.setup();
    const postPayloads: unknown[] = [];
    const patchPayloads: unknown[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?") && (!init?.method || init.method === "GET")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          items: [
            {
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
              notes: null,
              would_not_rewatch: false,
              watch_format: null,
              is_favorite: false,
              tags: [],
            },
          ],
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
        return mockJsonResponse({
          id: "ent_2",
          movie_id: "mov_2",
          tmdb_id: 329865,
          title: "Arrival",
          year: 2016,
          poster_url: null,
          genre_names: ["Drama"],
          current_rating: 5,
          watch_count: 1,
          first_watched_at: "2026-12-20T12:00:00Z",
          last_watched_at: "2026-12-20T12:00:00Z",
          is_favorite: true,
          tags: ["comfort-movie"],
          watches: [],
        }, 201);
      }
      if (url === "/api/v1/library/watches/w_1" && init?.method === "PATCH") {
        patchPayloads.push(JSON.parse(String(init.body)));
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
          is_favorite: true,
          tags: [],
          watches: [],
        });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    const favBtn = await screen.findByRole("button", { name: /Favorite Dune: Part Two/i });
    await user.click(favBtn);
    await waitFor(() => expect(patchPayloads).toEqual([{ is_favorite: true }]));

    // Quick-add with "+ Add details" expanded (unselected rating + Home pre-selected by default)
    await user.type(screen.getByRole("combobox", { name: /Search movies to add/i }), "Arrival");
    await user.click(await screen.findByRole("option", { name: /Arrival/i }));
    expect(screen.getByRole("button", { name: /Save Watch/i })).toBeDisabled();
    await user.click(
      screen.getByRole("radiogroup", { name: "Your rating" }).querySelectorAll('[role="radio"]')[3],
    );
    await user.click(screen.getByRole("button", { name: /\+ Add details/i }));
    expect(screen.queryByRole("button", { name: "IMAX" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Streaming" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Home" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("checkbox", { name: /One & Done/i }));
    await user.type(screen.getByPlaceholderText(/comfort-movie/i), "comfort-movie");
    await user.type(screen.getByLabelText(/Watched with/i), "Alice, Bob");
    await user.type(screen.getByPlaceholderText(/Optional thoughts/i), "Mind-bending ending.");
    await user.click(screen.getByRole("button", { name: /Save Watch/i }));

    await waitFor(() => expect(postPayloads).toHaveLength(1));
    expect(postPayloads[0]).toMatchObject({
      tmdb_id: 329865,
      rating: 4,
      watch_format: "home",
      would_not_rewatch: true,
      tags: ["comfort-movie"],
      watched_with: ["Alice", "Bob"],
      notes: "Mind-bending ending.",
    });
  });

  it("sorts tag and companion pills alphabetically without mutating inputs (US-0057)", async () => {
    const rawCompanions = ["Zoe", "Alice", "bob"];
    const rawTags = ["thriller", "action", "date-night"];
    expect(sortPillsAlphabetically(rawCompanions)).toEqual(["Alice", "bob", "Zoe"]);
    expect(sortPillsAlphabetically(rawTags)).toEqual(["action", "date-night", "thriller"]);
    expect(rawCompanions).toEqual(["Zoe", "Alice", "bob"]);
    expect(rawTags).toEqual(["thriller", "action", "date-night"]);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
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
              watch_id: "w_sort",
              entry_id: "ent_sort",
              movie_id: "mov_sort",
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
              notes: null,
              would_not_rewatch: false,
              watch_format: "home",
              watched_with: ["Zoe", "Alice", "bob"],
              is_favorite: false,
              tags: ["thriller", "action", "date-night"],
            },
          ],
        });
      }
      return mockJsonResponse({});
    });

    render(<App />);
    await screen.findByRole("heading", { name: "Dune: Part Two" });
    const card = document.querySelector("article.movie-card-visual");
    const tagTexts = Array.from(card?.querySelectorAll(".tag-pill") ?? []).map(
      (el) => el.textContent?.trim(),
    );
    const companionTexts = Array.from(card?.querySelectorAll(".companion-pill") ?? []).map(
      (el) => el.textContent?.trim(),
    );
    expect(tagTexts).toEqual(["#action", "#date-night", "#thriller"]);
    expect(companionTexts).toEqual(["👤 Alice", "👤 bob", "👤 Zoe"]);
    const homeBadge = screen.getByRole("img", { name: "Watched at Home" });
    expect(homeBadge).toHaveAttribute("data-tooltip", "Home");
    expect(homeBadge.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText(/^home$/)).not.toBeInTheDocument();
  });

  it("renders accessible SVG watch format badges on cards and icon+text labels in pickers (US-0058)", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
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
              watch_id: "w_t",
              entry_id: "ent_t",
              movie_id: "mov_t",
              tmdb_id: 1,
              title: "Theater Film",
              year: 2024,
              poster_url: null,
              genre_names: ["Drama"],
              rating: 5,
              watched_at: "2026-12-02T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 1,
              watch_format: "theater",
              is_favorite: false,
              tags: [],
            },
            {
              watch_id: "w_a",
              entry_id: "ent_a",
              movie_id: "mov_a",
              tmdb_id: 2,
              title: "Plane Film",
              year: 2024,
              poster_url: null,
              genre_names: ["Comedy"],
              rating: 3,
              watched_at: "2026-12-01T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 1,
              watch_format: "airplane",
              is_favorite: false,
              tags: [],
            },
          ],
        });
      }
      return mockJsonResponse({ tags: [], watched_with: [] });
    });

    render(<App />);
    expect(await screen.findByRole("img", { name: "Watched in Theater" })).toHaveAttribute(
      "data-tooltip",
      "Theater",
    );
    expect(screen.getByRole("img", { name: "Watched on Airplane" })).toHaveAttribute(
      "data-tooltip",
      "Airplane",
    );
    expect(screen.queryByText(/^theater$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^airplane$/)).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /\+ Details/i })[0]);
    for (const label of ["Theater", "Home", "Airplane"]) {
      const chip = screen.getByRole("button", { name: label });
      expect(chip.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("preserves entered details when collapsing the details accordion before Save Watch (TASK-0079)", async () => {
    const user = userEvent.setup();
    let postedBody: Record<string, unknown> | null = null;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/movies/search?")) {
        return mockJsonResponse({
          results: [
            {
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              watch_count: 0,
            },
          ],
        });
      }
      if (url === "/api/v1/library/watches" && init?.method === "POST") {
        postedBody = JSON.parse(String(init.body)) as Record<string, unknown>;
        return mockJsonResponse({
          id: "ent_1",
          movie_id: "mov_1",
          tmdb_id: 693134,
          title: "Dune: Part Two",
          year: 2024,
          current_rating: 5,
          watch_count: 1,
          is_favorite: true,
          tags: ["imax-night"],
          watches: [],
        });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
      }
      return mockJsonResponse({ tags: [], watched_with: [] });
    });

    render(<App />);
    const search = await screen.findByRole("combobox", { name: /Search movies to add/i });
    await user.type(search, "Dune");
    await user.click(await screen.findByRole("option", { name: /Dune: Part Two/i }));
    await user.click(screen.getByRole("radio", { name: "5 stars" }));
    await user.click(screen.getByRole("button", { name: /\+ Add details/i }));
    await user.click(screen.getByRole("button", { name: /Mark Favorite/i }));
    await user.click(screen.getByRole("checkbox", { name: /One & Done/i }));
    await user.type(screen.getByLabelText(/Watched with/i), "Alice");
    await user.type(screen.getByLabelText(/^Tags/i), "imax-night");
    await user.type(screen.getByPlaceholderText(/Optional thoughts/i), "Great sound");
    await user.click(screen.getByRole("button", { name: /Hide details/i }));
    await user.click(screen.getByRole("button", { name: /Save Watch/i }));

    await waitFor(() => expect(postedBody).not.toBeNull());
    expect(postedBody).toMatchObject({
      tmdb_id: 693134,
      rating: 5,
      watch_format: "home",
      is_favorite: true,
      would_not_rewatch: true,
      watched_with: ["Alice"],
      tags: ["imax-night"],
      notes: "Great sound",
    });
  });
});
