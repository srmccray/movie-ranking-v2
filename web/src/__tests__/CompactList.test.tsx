import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

describe("Pattern A Compact Quick-Edit List View (TASK-0055)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("switches to Compact List, auto-saves date & format, expands enrichment, and handles 2-tap delete + Escape", async () => {
    const user = userEvent.setup();
    const patchCalls: Array<{ url: string; body: Record<string, unknown> }> = [];
    const deleteCalls: string[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();

      if (url.endsWith("/api/v1/auth/me")) {
        return mockJsonResponse({ owner_id: "usr_sam", email: "sam@example.com" });
      }
      if (url.startsWith("/api/v1/library/vocabulary")) {
        return mockJsonResponse({ tags: [{ value: "imax", count: 1 }], watched_with: [{ value: "Alice", count: 1 }] });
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
              poster_url: null,
              genre_names: ["Science Fiction"],
              runtime_minutes: 166,
              director: "Denis Villeneuve",
              rating: 4,
              watched_at: "2026-12-01T12:00:00Z",
              watch_number: 1,
              watch_format: "home",
              notes: "Great sound",
              would_not_rewatch: false,
              is_favorite: false,
              tags: ["zeta", "alpha"],
              watched_with: ["Bob", "Alice"],
            },
          ],
        });
      }
      if (url.endsWith("/api/v1/library/watches/w1") && method === "PATCH") {
        const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
        patchCalls.push({ url, body });
        return mockJsonResponse({
          watch_id: "w1",
          entry_id: "e1",
          movie_id: "m1",
          tmdb_id: 693134,
          title: "Dune: Part Two",
          year: 2024,
          poster_url: null,
          genre_names: ["Science Fiction"],
          runtime_minutes: 166,
          director: "Denis Villeneuve",
          rating: Number(body.rating ?? 4),
          watched_at: String(body.watched_at ?? "2026-12-01T12:00:00Z"),
          watch_number: 1,
          watch_format: body.watch_format !== undefined ? body.watch_format : "home",
          notes: body.notes !== undefined ? body.notes : "Great sound",
          would_not_rewatch: Boolean(body.would_not_rewatch ?? false),
          is_favorite: Boolean(body.is_favorite ?? false),
          tags: Array.isArray(body.tags) ? body.tags : ["zeta", "alpha"],
          watched_with: Array.isArray(body.watched_with) ? body.watched_with : ["Bob", "Alice"],
        });
      }
      if (url.endsWith("/api/v1/library/watches/w1") && method === "DELETE") {
        deleteCalls.push(url);
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return mockJsonResponse({}, 200);
    });

    render(<App />);
    expect(await screen.findByText("Dune: Part Two")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Compact List" }));
    expect(screen.getByLabelText("Compact row for Dune: Part Two")).toBeInTheDocument();

    // Auto-save inline date change without separate Save button
    const dateInput = screen.getByLabelText("Watch date for Dune: Part Two");
    fireEvent.change(dateInput, { target: { value: "2026-12-15" } });
    await waitFor(() =>
      expect(patchCalls.some((c) => c.body.watched_at === "2026-12-15T12:00:00Z")).toBe(true),
    );

    // 1-click format button
    await user.click(screen.getByRole("button", { name: "Theater format for Dune: Part Two" }));
    await waitFor(() =>
      expect(patchCalls.some((c) => c.body.watch_format === "theater")).toBe(true),
    );

    // Inline details expand
    await user.click(screen.getByRole("button", { name: /Edit details for Dune: Part Two/i }));
    expect(screen.getByRole("button", { name: "Save Details" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("button", { name: "Save Details" })).not.toBeInTheDocument();

    // 2-tap Delete with Escape dismiss then Confirm Delete
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("button", { name: "Confirm Delete" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Confirm Delete" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Confirm Delete" }));
    await waitFor(() => expect(deleteCalls).toHaveLength(1));
  });
});
