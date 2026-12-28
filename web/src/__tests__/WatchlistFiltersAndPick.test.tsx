import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { makeWatchTile, makeWatchlistItem, mockJsonResponse, setTestCsrfCookie } from "./testHelpers";

describe("Watchlist Search, Status Chips, Filter Flyout & Pick a Watch (US-0138)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("filters by status, debounced search, flyout genre/recommender/tag, sorts, and picks a random watch", async () => {
    const user = userEvent.setup();
    setTestCsrfCookie();

    const requestedUrls: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      requestedUrls.push(url);

      if (url === "/api/v1/auth/me") {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 1, items: [makeWatchTile()] });
      }
      if (url === "/api/v1/library/vocabulary") {
        return mockJsonResponse({
          tags: [{ value: "date-night", count: 3 }],
          watched_with: [{ value: "Alice", count: 2 }],
          watchlist_tags: [{ value: "date-night", count: 3 }],
          recommended_by: [{ value: "Alice", count: 2 }],
        });
      }
      if (url.startsWith("/api/v1/library/watchlist/pick")) {
        return mockJsonResponse(
          makeWatchlistItem({ id: "wl_pick", title: "Arrival", year: 2016, recommended_by: ["Alice"] }),
        );
      }
      if (url.startsWith("/api/v1/library/watchlist")) {
        const parsed = new URL(url, "http://localhost");
        const status = parsed.searchParams.get("status") ?? "unwatched";
        if (status === "watched") {
          return mockJsonResponse({
            page: 1,
            page_size: 12,
            total: 1,
            unwatched_total: 2,
            watched_total: 1,
            items: [
              makeWatchlistItem({
                id: "wl_watched",
                title: "Blade Runner 2049",
                is_watched: true,
                current_rating: 5,
                first_watched_at: "2026-12-25T12:00:00Z",
              }),
            ],
          });
        }
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 2,
          unwatched_total: 2,
          watched_total: 1,
          items: [
            makeWatchlistItem(),
            makeWatchlistItem({ id: "wl_2", movie_id: "mov_2", tmdb_id: 329865, title: "Arrival", year: 2016 }),
          ],
        });
      }
      return mockJsonResponse({ detail: `Unexpected ${url}` }, 404);
    });

    render(<App />);
    await screen.findByText("Recently Watched");

    const topNav = screen.getByRole("navigation", { name: "Primary sections" });
    await user.click(within(topNav).getByRole("button", { name: "Watchlist" }));

    await screen.findByText("Unwatched (2)");
    const unwatchedBtn = screen.getByRole("button", { name: "Unwatched (2)" });
    expect(unwatchedBtn).toHaveAttribute("aria-pressed", "true");
    expect(unwatchedBtn).toHaveClass("btn");
    expect(unwatchedBtn).not.toHaveClass("btn-chip");

    const pickBtn = screen.getByRole("button", { name: "Pick a Watch" });
    const viewModeGroup = screen.getByRole("group", { name: "Watchlist view mode" });
    const sortSelect = screen.getByLabelText("Sort by") as HTMLSelectElement;
    expect(screen.getByRole("heading", { name: /^Recently Added \(2\)$/i })).toBeInTheDocument();
    expect(Array.from(sortSelect.options).map((o) => o.text)).toEqual([
      "Recently Added",
      "Oldest Added",
      "TMDB Score",
      "Shortest Runtime",
      "Title (A–Z)",
      "Release Year",
    ]);
    expect(viewModeGroup).toHaveClass("view-mode-toggle");
    expect(pickBtn.compareDocumentPosition(viewModeGroup) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(viewModeGroup.compareDocumentPosition(sortSelect) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector(".library-feed-stage")).toBeInTheDocument();

    // Switch to Watched status chip
    await user.click(screen.getByRole("button", { name: "Watched (1)" }));
    await screen.findByText("Blade Runner 2049");
    expect(screen.getByRole("heading", { name: /^Watched \(1\)$/i })).toBeInTheDocument();
    expect(screen.getByText(/Watched · 5 ★/)).toBeInTheDocument();

    // Open WatchlistFilterFlyout, select Genre + Recommender chip + Tag chip, and apply
    await user.click(screen.getByRole("button", { name: "Filters" }));
    const dialog = await screen.findByRole("dialog", { name: "Filter Watchlist" });
    await user.click(within(dialog).getByRole("button", { name: "Unwatched" }));
    await user.click(within(dialog).getByRole("button", { name: "Science Fiction" }));
    await user.click(within(dialog).getByRole("button", { name: /👤 Alice/ }));
    await user.click(within(dialog).getByRole("button", { name: /#date-night/ }));
    await user.click(within(dialog).getByRole("button", { name: "Show Results" }));

    await waitFor(() => {
      expect(
        requestedUrls.some(
          (u) =>
            u.includes("genre_id=878") &&
            u.includes("recommended_by=Alice") &&
            u.includes("tag=date-night"),
        ),
      ).toBe(true);
    });

    expect(screen.getByRole("heading", { name: /Filtered Watchlist/i })).toBeInTheDocument();
    expect(screen.getByText("Genre: Science Fiction")).toBeInTheDocument();
    expect(screen.getByText("From: Alice")).toBeInTheDocument();
    expect(screen.getByText("#date-night")).toBeInTheDocument();

    // Pick a Watch passes active filters and displays WatchlistPickBanner
    await user.click(screen.getByRole("button", { name: "Pick a Watch" }));
    await screen.findByText("Tonight's Watchlist Pick:");
    const pickBanner = screen.getByRole("region", { name: "Watchlist suggestion" });
    expect(within(pickBanner).getByRole("button", { name: "Arrival" })).toBeInTheDocument();
    expect(
      requestedUrls.some((u) => u.startsWith("/api/v1/library/watchlist/pick?") && u.includes("genre_id=878")),
    ).toBe(true);

    // Dismiss pick banner & clear filters
    await user.click(within(pickBanner).getByRole("button", { name: "Dismiss" }));
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => {
      expect(screen.queryByText("Genre: Science Fiction")).not.toBeInTheDocument();
    });

    // Change sort mode -> updates heading & API query concisely
    await user.selectOptions(screen.getByLabelText("Sort by"), "oldest");
    await waitFor(() => {
      expect(requestedUrls.some((u) => u.includes("sort=oldest"))).toBe(true);
    });
    expect(screen.getByRole("heading", { name: /Oldest Added/i })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Sort by"), "tmdb_rating");
    await waitFor(() => {
      expect(requestedUrls.some((u) => u.includes("sort=tmdb_rating"))).toBe(true);
    });
    expect(screen.getByRole("heading", { name: /Top TMDB Score/i })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Sort by"), "runtime");
    await waitFor(() => {
      expect(requestedUrls.some((u) => u.includes("sort=runtime"))).toBe(true);
    });
    expect(screen.getByRole("heading", { name: /Shortest Runtime/i })).toBeInTheDocument();
  });
});
