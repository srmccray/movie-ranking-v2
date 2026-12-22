import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { api } from "../api/client";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("Immediate Companion/Tag Save & Pattern A Combobox (US-0049)", () => {
  beforeEach(() => {
    document.cookie = "csrf_token=csrf_test_123; path=/";
    api.clearVocabularyCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reconciles watched_with and normalized tags immediately after inline Save Details without reload", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?") && (!init?.method || init.method === "GET")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 2,
          items: [
            {
              watch_id: "w_2",
              entry_id: "ent_1",
              movie_id: "mov_1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              rating: 5,
              watched_at: "2026-12-10T12:00:00Z",
              source: "manual",
              watch_number: 2,
              total_watches: 2,
              notes: null,
              would_not_rewatch: false,
              watch_format: "home",
              watched_with: [],
              is_favorite: false,
              tags: [],
            },
            {
              watch_id: "w_1",
              entry_id: "ent_1",
              movie_id: "mov_1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: null,
              genre_names: ["Science Fiction"],
              rating: 4,
              watched_at: "2026-01-10T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 2,
              notes: null,
              would_not_rewatch: false,
              watch_format: "theater",
              watched_with: [],
              is_favorite: false,
              tags: [],
            },
          ],
        });
      }
      if (url === "/api/v1/library/vocabulary") {
        return mockJsonResponse({
          tags: [{ value: "comfort-movie", count: 3 }],
          watched_with: [{ value: "Alice", count: 2 }],
        });
      }
      if (url === "/api/v1/library/watches/w_2" && init?.method === "PATCH") {
        return mockJsonResponse({
          id: "ent_1",
          movie_id: "mov_1",
          tmdb_id: 693134,
          title: "Dune: Part Two",
          year: 2024,
          poster_url: null,
          genre_names: ["Science Fiction"],
          current_rating: 5,
          watch_count: 2,
          first_watched_at: "2026-01-10T12:00:00Z",
          last_watched_at: "2026-12-10T12:00:00Z",
          is_favorite: false,
          tags: ["date-night"],
          watches: [
            {
              id: "w_2",
              watched_at: "2026-12-10T12:00:00Z",
              rating: 5,
              source: "manual",
              notes: null,
              would_not_rewatch: false,
              watch_format: "home",
              watched_with: ["Alice"],
            },
          ],
        });
      }
      return mockJsonResponse({}, 404);
    });

    render(<App />);
    const detailsBtns = await screen.findAllByRole("button", { name: /\+ Details/i });
    await user.click(detailsBtns[0]);

    // Quick-tap chip adds Alice, freeform tag input normalizes "Date Night" -> "date-night" via server reconciliation
    await user.click(await screen.findByRole("button", { name: /\+ 👤 Alice/i }));
    await user.type(screen.getByLabelText("Tags"), "Date Night");
    await user.click(screen.getByRole("button", { name: /Save Details/i }));

    expect(await screen.findByText("👤 Alice")).toBeInTheDocument();
    // Both rewatch tiles sharing ent_1 immediately receive server-normalized #date-night
    await waitFor(() => expect(screen.getAllByText("#date-night")).toHaveLength(2));
  });

  it("supports 1-tap vocabulary filter pills inside LibraryFilterModal", async () => {
    const user = userEvent.setup();
    const watchCalls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        watchCalls.push(url);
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
              rating: 5,
              watched_at: "2026-12-10T12:00:00Z",
              source: "manual",
              watch_number: 1,
              total_watches: 1,
              notes: null,
              would_not_rewatch: false,
              watch_format: "home",
              watched_with: ["Alice"],
              is_favorite: false,
              tags: ["comfort-movie"],
            },
          ],
        });
      }
      if (url === "/api/v1/library/vocabulary") {
        return mockJsonResponse({
          tags: [{ value: "comfort-movie", count: 3 }],
          watched_with: [{ value: "Alice", count: 2 }],
        });
      }
      return mockJsonResponse({}, 404);
    });

    render(<App />);
    await user.click(await screen.findByRole("button", { name: /^Filters$/i }));
    await user.click(await screen.findByRole("button", { name: /#comfort-movie \(3\)/i }));
    await user.click(screen.getByRole("button", { name: /👤 Alice \(2\)/i }));
    await user.click(screen.getByRole("button", { name: /Show Results/i }));

    await waitFor(() =>
      expect(
        watchCalls.some(
          (u) => u.includes("tag=comfort-movie") && u.includes("watched_with=Alice"),
        ),
      ).toBe(true),
    );
  });
});
