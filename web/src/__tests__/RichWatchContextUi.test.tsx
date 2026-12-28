import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import {
  createMockApiFetch,
  makeWatchTile,
  mockJsonResponse,
  setTestCsrfCookie,
} from "./testHelpers";

describe("Platform Chips, 8-Chip Standout Palette & Undated Toggle UI (US-0151)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  it("captures Theater platform chip, 8-chip standout aspects, and Seen previously toggle in LogWatchModal", async () => {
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
    await user.click(screen.getByRole("button", { name: "Theater" }));
    expect(screen.getByRole("button", { name: "IMAX" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "IMAX" }));
    await user.click(screen.getByRole("button", { name: "Visuals" }));
    await user.click(screen.getByRole("button", { name: "Score" }));
    await user.click(screen.getByRole("checkbox", { name: /Seen previously/i }));
    await user.click(screen.getByRole("button", { name: /Save Watch/i }));

    await waitFor(() => expect(postPayloads).toHaveLength(1));
    expect(postPayloads[0]).toMatchObject({
      tmdb_id: 329865,
      rating: 4,
      watch_format: "theater",
      watch_platform: "IMAX",
      standout_aspects: ["visuals", "score"],
      has_exact_date: false,
    });
  });

  it("displays platform, standout craft pills, Seen previously, and supports filtering", async () => {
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
            watch_platform: "IMAX",
            standout_aspects: ["visuals", "score"],
            has_exact_date: false,
          }),
        ],
      },
    );

    render(<App />);
    expect(await screen.findByText("IMAX")).toBeInTheDocument();
    expect(screen.getByText("✦ Visuals")).toBeInTheDocument();
    expect(screen.getByText("✦ Score")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /currently Seen previously/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Filters/i }));
    await user.click(screen.getByRole("button", { name: "Visuals" }));
    await user.type(screen.getByLabelText("Filter by platform"), "IMAX");
    await user.click(screen.getByRole("button", { name: "Seen previously only" }));
    await user.click(screen.getByRole("button", { name: "Show Results" }));

    await waitFor(() =>
      expect(
        watchRequests.some(
          (u) =>
            u.includes("watch_platform=IMAX") &&
            u.includes("standout_aspect=visuals") &&
            u.includes("has_exact_date=false"),
        ),
      ).toBe(true),
    );
    const activeBar = screen.getByRole("region", { name: "Active filters" });
    expect(within(activeBar).getByText("Platform: IMAX")).toBeInTheDocument();
    expect(within(activeBar).getByText("Standout: Visuals")).toBeInTheDocument();
    expect(within(activeBar).getByText("Seen previously only")).toBeInTheDocument();
  });
});
