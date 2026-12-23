import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import {
  BACKDROP_SNAPSHOT_KEY,
  BACKDROP_STORAGE_KEY,
  initBackdropBeforeRender,
  resolveGenreMood,
} from "../hooks/useBackdropTheme";

function mockJsonResponse(data: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("Ambient Background Theme System (TASK-0064)", () => {
  let store: Record<string, string> = {};

  beforeEach(() => {
    store = {};
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => (k in store ? store[k] : null),
        setItem: (k: string, v: string) => {
          store[k] = String(v);
        },
        removeItem: (k: string) => {
          delete store[k];
        },
        clear: () => {
          store = {};
        },
      },
    });
  });

  afterEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.backdrop;
    delete document.documentElement.dataset.genreMood;
    vi.restoreAllMocks();
  });

  it("defaults to genre_aura and resolves genre mood with minimal fallback", () => {
    expect(initBackdropBeforeRender()).toBe("genre_aura");
    expect(document.documentElement.dataset.backdrop).toBe("genre_aura");
    expect(resolveGenreMood([])).toBe("minimal");
    expect(
      resolveGenreMood([
        {
          watch_id: "w1",
          entry_id: "e1",
          movie_id: "m1",
          tmdb_id: 1,
          title: "Alien",
          year: 1979,
          poster_url: null,
          genre_names: ["Horror", "Science Fiction"],
          runtime_minutes: 117,
          director: "Ridley Scott",
          rating: 5,
          watched_at: "2026-12-01T12:00:00Z",
          watch_number: 1,
          total_watches: 1,
          source: "manual",
          is_favorite: false,
          would_not_rewatch: false,
        },
      ]),
    ).toBe("horror_thriller");
  });

  it("switches backdrops in Account menu, retains snapshot across filters, and clears snapshot on sign-out", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.endsWith("/api/v1/auth/logout")) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          items: [
            {
              watch_id: "w1",
              entry_id: "e1",
              movie_id: "m1",
              tmdb_id: 693134,
              title: "Dune: Part Two",
              year: 2024,
              poster_url: "https://image.tmdb.org/t/p/w342/dune.jpg",
              genre_names: ["Science Fiction"],
              runtime_minutes: 166,
              director: "Denis Villeneuve",
              rating: 5,
              watched_at: "2026-12-01T12:00:00Z",
              watch_number: 1,
            },
          ],
        });
      }
      return mockJsonResponse({}, 200);
    });

    render(<App />);
    expect(await screen.findByText("Dune: Part Two")).toBeInTheDocument();
    await waitFor(() =>
      expect(window.localStorage.getItem(BACKDROP_SNAPSHOT_KEY)).toContain("scifi_action"),
    );

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    const group = screen.getByRole("group", { name: "Background atmosphere" });
    expect(group).toBeInTheDocument();

    for (const [label, key, expectsVignette] of [
      ["Latest Watch", "latest_poster", true],
      ["Poster Mosaic", "poster_mosaic", true],
      ["Velvet Cinema", "velvet_cinema", false],
      ["Obsidian Minimal", "minimal", false],
      ["Genre Aura", "genre_aura", false],
    ] as const) {
      await user.click(screen.getByRole("button", { name: label }));
      expect(window.localStorage.getItem(BACKDROP_STORAGE_KEY)).toBe(key);
      expect(document.documentElement.dataset.backdrop).toBe(key);
      const vignette = document.querySelector(".ambient-vignette");
      if (expectsVignette) {
        expect(vignette).toBeInTheDocument();
      } else {
        expect(vignette).not.toBeInTheDocument();
      }
    }

    await user.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(window.localStorage.getItem(BACKDROP_SNAPSHOT_KEY)).toBeNull());
  });
});
