import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import {
  createMockApiFetch,
  makeWatchTile,
  mockJsonResponse,
  setTestCsrfCookie,
} from "./testHelpers";

describe("8-Chip Standout Palette & Undated Toggle UI (US-0151, US-0160)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("captures format, 8-chip standout aspects, and Seen previously toggle without platform controls", async () => {
    const user = userEvent.setup();
    const postPayloads: unknown[] = [];

    createMockApiFetch((url, init) => {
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
        return mockJsonResponse(
          {
            id: "ent_2",
            movie_id: "mov_2",
            tmdb_id: 329865,
            title: "Arrival",
            year: 2016,
            poster_url: null,
            genre_names: ["Drama"],
            current_rating: 4.5,
            watch_count: 1,
            first_watched_at: "2026-12-20T12:00:00Z",
            last_watched_at: "2026-12-20T12:00:00Z",
            is_favorite: false,
            tags: [],
            recommended_by: [],
            watches: [],
          },
          201,
        );
      }
      return null;
    });

    render(<App />);
    await user.type(await screen.findByRole("combobox", { name: /Search movies to add/i }), "Arrival");
    await user.click(await screen.findByRole("option", { name: /Arrival/i }));

    await user.click(screen.getByRole("radio", { name: "4 stars" }));
    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.queryByRole("button", { name: "Netflix" })).toBeNull();
    expect(screen.queryByLabelText("Custom platform")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Theater" }));
    expect(screen.queryByRole("button", { name: "IMAX" })).toBeNull();
    expect(screen.queryByLabelText("Custom platform")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Visuals" }));
    await user.click(screen.getByRole("button", { name: "Score" }));
    await user.click(screen.getByRole("checkbox", { name: /Seen previously/i }));
    await user.click(screen.getByRole("button", { name: /Save Watch/i }));

    await waitFor(() => expect(postPayloads).toHaveLength(1));
    expect(postPayloads[0]).toMatchObject({
      tmdb_id: 329865,
      rating: 4,
      watch_format: "theater",
      standout_aspects: ["visuals", "score"],
      has_exact_date: false,
    });
    expect(postPayloads[0]).not.toHaveProperty("watch_platform");
  });

  it("displays standout craft pills, Seen previously, and supports filtering without platform filter", async () => {
    const user = userEvent.setup();
    const watchRequests: string[] = [];

    createMockApiFetch(
      (url) => {
        if (url.startsWith("/api/v1/library/watches?")) {
          watchRequests.push(url);
        }
        return null;
      },
      {
        watches: [
          makeWatchTile({
            watch_id: "w_ctx",
            title: "Blade Runner 2049",
            watch_format: "theater",
            standout_aspects: ["visuals", "score"],
            has_exact_date: false,
          }),
        ],
      },
    );

    render(<App />);
    expect(await screen.findByText("✦ Visuals")).toBeInTheDocument();
    expect(screen.getByText("✦ Score")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /currently Seen previously/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Filters/i }));
    expect(screen.queryByLabelText("Filter by platform")).toBeNull();
    expect(screen.queryByRole("button", { name: "Missing platform" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Visuals" }));
    await user.click(screen.getByRole("button", { name: "Seen previously only" }));
    await user.click(screen.getByRole("button", { name: "Show Results" }));

    await waitFor(() =>
      expect(
        watchRequests.some(
          (u) => u.includes("standout_aspect=visuals") && u.includes("has_exact_date=false"),
        ),
      ).toBe(true),
    );
    const activeBar = screen.getByRole("region", { name: "Active filters" });
    expect(within(activeBar).getByText("Standout: Visuals")).toBeInTheDocument();
    expect(within(activeBar).getByText("Seen previously only")).toBeInTheDocument();
  });
});
