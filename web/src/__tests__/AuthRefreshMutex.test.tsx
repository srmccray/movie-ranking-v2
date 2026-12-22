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

describe("Single-Flight Token Refresh & Session-Expiry Recovery (TASK-0039)", () => {
  beforeEach(() => {
    document.cookie = "csrf_token=csrf_test_123; path=/";
  });

  afterEach(() => {
    document.cookie = "csrf_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    vi.restoreAllMocks();
  });

  it("coalesces 4 concurrent 401 responses into one POST /api/v1/auth/refresh and replays all callers", async () => {
    let refreshCount = 0;
    let refreshed = false;

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/v1/auth/refresh") {
        refreshCount += 1;
        refreshed = true;
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      if (!refreshed) {
        return mockJsonResponse({ detail: "Token verification failed: Signature has expired" }, 401);
      }
      if (url.endsWith("/stats")) {
        return mockJsonResponse({
          unique_movies: 1,
          total_watches: 1,
          total_rewatches: 0,
          average_rating: 5,
          total_runtime_minutes: 120,
          longest_streak_days: 1,
        });
      }
      if (url.endsWith("/activity")) {
        return mockJsonResponse({ start_date: "2026-01-01", end_date: "2026-12-21", activity: [] });
      }
      if (url.endsWith("/genres")) {
        return mockJsonResponse({ genres: [] });
      }
      if (url.endsWith("/ratings")) {
        return mockJsonResponse({ distribution: [] });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    const [s, a, g, r] = await Promise.all([
      api.getStats(),
      api.getActivity(),
      api.getGenres(),
      api.getRatings(),
    ]);

    expect(refreshCount).toBe(1);
    expect(s.total_watches).toBe(1);
    expect(a.activity).toEqual([]);
    expect(g.genres).toEqual([]);
    expect(r.distribution).toEqual([]);
  });

  it("silently refreshes /api/v1/auth/me when csrf_token exists, and skips refresh for anonymous boot", async () => {
    let refreshCalls = 0;
    let meCalls = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/v1/auth/refresh") {
        refreshCalls += 1;
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      if (url === "/api/v1/auth/me") {
        meCalls += 1;
        if (meCalls === 1) {
          return mockJsonResponse({ detail: "Expired" }, 401);
        }
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    const profile = await api.getMe();
    expect(profile.email).toBe("sam@example.com");
    expect(refreshCalls).toBe(1);

    // Anonymous visitor (no csrf_token cookie) skips /refresh completely
    document.cookie = "csrf_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/v1/auth/refresh") {
        refreshCalls += 1;
      }
      return mockJsonResponse({ detail: "Missing token" }, 401);
    });

    await expect(api.getMe()).rejects.toThrow(/Missing token/);
    expect(refreshCalls).toBe(1);
  });

  it("transitions cleanly to Sign-In with a friendly notice when refresh fails", async () => {
    const user = userEvent.setup();
    let expireSession = false;

    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/v1/auth/me") {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/watches?")) {
        return mockJsonResponse({ page: 1, page_size: 12, total: 0, items: [] });
      }
      if (url === "/api/v1/auth/refresh") {
        return mockJsonResponse({ detail: "Refresh session rejected." }, 401);
      }
      if (expireSession) {
        return mockJsonResponse({ detail: "Token verification failed: Signature has expired" }, 401);
      }
      return mockJsonResponse({ detail: "Unexpected" }, 404);
    });

    render(<App />);
    const analyticsBtns = await screen.findAllByRole("button", { name: "Analytics" });
    expireSession = true;
    await user.click(analyticsBtns[0]);

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Your session expired. Please sign in again.",
      ),
    );
    expect(screen.queryByText(/Signature has expired/i)).not.toBeInTheDocument();
  });
});