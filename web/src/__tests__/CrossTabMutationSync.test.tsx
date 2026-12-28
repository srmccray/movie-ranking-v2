import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { api } from "../api/client";
import { makeDashboardPayload, makeWatchTile, mockJsonResponse } from "./testHelpers";

describe("Reactive Cross-Tab Cache Sync (US-0165)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("refreshes Movies feed on tab switch after mutating a watch while on Analytics", async () => {
    const user = userEvent.setup();
    let currentNotes = "Original watch note";
    let watchFeedFetches = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ sub: "usr_quinn", email: "quinn@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        watchFeedFetches += 1;
        return mockJsonResponse({
          page: 1,
          page_size: 12,
          total: 1,
          items: [makeWatchTile({ watch_id: "w1", notes: currentNotes })],
        });
      }
      if (url === "/api/v1/library/watches/w1" && method === "PATCH") {
        currentNotes = "Updated from Analytics";
        return mockJsonResponse({
          id: "ent_1",
          movie_id: "mov_1",
          current_rating: 5,
          watch_count: 1,
          first_watched_at: "2026-12-01T12:00:00Z",
          last_watched_at: "2026-12-01T12:00:00Z",
          is_favorite: false,
          tags: [],
        });
      }
      if (url === "/api/v1/library/vocabulary") {
        return mockJsonResponse({ watched_with: [], recommended_by: [], tags: [] });
      }
      if (url.startsWith("/api/v1/analytics/dashboard")) {
        return mockJsonResponse(makeDashboardPayload());
      }
      return mockJsonResponse({ detail: `Unhandled ${url}` }, 404);
    });

    render(<App />);
    await screen.findByText("Dune: Part Two");
    expect(screen.getByText("Original watch note")).toBeInTheDocument();
    expect(watchFeedFetches).toBe(1);

    await user.click(screen.getAllByRole("button", { name: /^Analytics$/i })[0]);
    await screen.findByRole("heading", { name: /Viewing Analytics/i });

    await act(async () => {
      await api.editWatch("w1", { notes: "Updated from Analytics" });
    });

    await user.click(screen.getAllByRole("button", { name: /^Movies$/i })[0]);
    await waitFor(() => {
      expect(watchFeedFetches).toBe(2);
      expect(screen.getByText("Updated from Analytics")).toBeInTheDocument();
    });
  });
});
