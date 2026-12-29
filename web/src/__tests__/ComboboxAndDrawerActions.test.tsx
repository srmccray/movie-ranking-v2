import { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompactWatchRow } from "../components/library/CompactWatchRow";
import { LibraryFilterBar } from "../components/library/LibraryFilterBar";
import { MovieAutocomplete } from "../components/common/MovieAutocomplete";
import { MovieDetailDrawer } from "../components/common/MovieDetailDrawer";
import { TokenPillInput } from "../components/common/TokenPillInput";
import { WatchFormatBadge } from "../components/library/WatchFormatIcon";
import type { MovieDetailResponse, WatchFilters, WatchTile } from "../api/client";
import { mockJsonResponse, setTestCsrfCookie } from "./testHelpers";

function makeTile(overrides: Partial<WatchTile> = {}): WatchTile {
  return {
    watch_id: "w_1",
    entry_id: "ent_1",
    movie_id: "mov_1",
    tmdb_id: 693134,
    title: "Dune: Part Two",
    year: 2024,
    poster_url: null,
    genre_names: ["Science Fiction"],
    rating: 5,
    watched_at: "2026-12-01T12:00:00Z",
    source: "manual",
    watch_number: 1,
    total_watches: 1,
    notes: "Incredible sound",
    would_not_rewatch: false,
    watch_format: "theater",
    has_exact_date: true,
    watched_with: [],
    is_favorite: false,
    tags: [],
    ...overrides,
  };
}

function makeDetail(overrides: Partial<MovieDetailResponse> = {}): MovieDetailResponse {
  return {
    entry_id: "ent_1",
    movie_id: "mov_1",
    tmdb_id: 693134,
    title: "Dune: Part Two",
    year: 2024,
    poster_url: null,
    backdrop_url: null,
    genre_names: ["Science Fiction"],
    current_rating: 5,
    watch_count: 1,
    first_watched_at: "2026-12-01T12:00:00Z",
    last_watched_at: "2026-12-01T12:00:00Z",
    is_favorite: false,
    tags: [],
    watches: [
      {
        id: "w_1",
        watched_at: "2026-12-01T12:00:00Z",
        rating: 5,
        source: "manual",
        notes: "Incredible sound",
        would_not_rewatch: false,
        watch_format: "theater",
        has_exact_date: true,
        watched_with: [],
      },
    ],
    ...overrides,
  };
}

describe("Combobox Dismissal, CompactWatchRow, Drawer Actions & Filter Parity (US-0093..US-0096)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("dismisses MovieAutocomplete on outside click and tracks aria-activedescendant (US-0093)", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      mockJsonResponse({
        results: [
          { tmdb_id: 1, title: "Arrival", year: 2016, poster_url: null, genre_names: [], watch_count: 0 },
          { tmdb_id: 2, title: "Aftersun", year: 2022, poster_url: null, genre_names: [], watch_count: 1 },
        ],
      }),
    );

    render(
      <div>
        <MovieAutocomplete onSelect={vi.fn()} />
        <button type="button">Outside target</button>
      </div>,
    );

    const input = screen.getByRole("combobox", { name: "Search movies to add" });
    await user.type(input, "ar");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{ArrowDown}");
    expect(input.getAttribute("aria-activedescendant")).toBeTruthy();

    fireEvent.mouseDown(screen.getByRole("button", { name: "Outside target" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("supports arrow-key suggestion selection and preserves draft input on quick-add chips in TokenPillInput (US-0093)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <TokenPillInput
        label="Watched with"
        inputAriaLabel="Watched with"
        placeholder="Add companion"
        valueText=""
        suggestions={[
          { value: "Alice", count: 3 },
          { value: "Alex", count: 2 },
          { value: "Bob", count: 1 },
        ]}
        parseTokens={(raw) =>
          raw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        }
        selectedListAriaLabel="Selected companions"
        removeLabelPrefix="Remove"
        quickLabel="Quick companions"
        onChange={onChange}
      />,
    );

    const input = screen.getByRole("combobox", { name: "Watched with" });
    await user.type(input, "Al");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "+ Bob" }));
    expect(input).toHaveValue("Al");
    expect(screen.getByRole("listitem", { name: "Remove Bob" })).toBeInTheDocument();

    await user.click(input);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByRole("listitem", { name: "Remove Alice" })).toBeInTheDocument();
  });

  it("defers manual date keystrokes until blur, surfaces notes preview, and disables stars while saving (US-0094)", async () => {
    let resolvePatch!: () => void;
    const onPatchWatch = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolvePatch = resolve;
        }),
    );

    render(
      <CompactWatchRow
        tile={makeTile()}
        onInspectMovie={vi.fn()}
        onPatchWatch={onPatchWatch}
        onRefresh={vi.fn(async () => {})}
      />,
    );

    expect(screen.getByText("Incredible sound")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Edit details for Dune: Part Two/i })).toHaveTextContent(
      "✎ Details",
    );

    const dateInput = screen.getByLabelText("Watch date for Dune: Part Two");
    fireEvent.keyDown(dateInput, { key: "2" });
    fireEvent.change(dateInput, { target: { value: "2026-12-10" } });
    await new Promise((r) => setTimeout(r, 150));
    expect(onPatchWatch).not.toHaveBeenCalled();

    fireEvent.blur(dateInput);
    await waitFor(() =>
      expect(onPatchWatch).toHaveBeenCalledWith("w_1", "ent_1", {
        watched_at: "2026-12-10T12:00:00Z",
      }),
    );
    expect(screen.getByRole("radio", { name: "5 stars" })).toBeDisabled();
    resolvePatch();
    await waitFor(() => expect(screen.getByRole("radio", { name: "5 stars" })).not.toBeDisabled());
  });

  it("supports one-tap Log Rewatch and Favorite toggle inside MovieDetailDrawer (US-0095)", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/v1/library/watches/w_1") && init?.method === "PATCH") {
        return mockJsonResponse(makeDetail({ is_favorite: true }));
      }
      if (url.endsWith("/api/v1/library/watches") && init?.method === "POST") {
        return mockJsonResponse({ movie_id: "mov_1" }, 201);
      }
      return mockJsonResponse({}, 404);
    });
    const onRefreshMovie = vi.fn(async () => {});
    const onLibraryMutated = vi.fn(async () => {});

    render(
      <MovieDetailDrawer
        open
        detail={makeDetail()}
        loading={false}
        error={null}
        returnFocusTo={null}
        onRefreshMovie={onRefreshMovie}
        onLibraryMutated={onLibraryMutated}
        onClose={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Favorite Dune: Part Two" }));
    await waitFor(() =>
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/v1/library/watches/w_1",
        expect.objectContaining({ method: "PATCH" }),
      ),
    );
    expect(onRefreshMovie).toHaveBeenCalledWith("mov_1");
    expect(onLibraryMutated).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "+ Log Rewatch" }));
    const saveBtn = await screen.findByRole("button", { name: "Save Watch" });
    const modal = saveBtn.closest('[role="dialog"]') as HTMLElement;
    expect(modal).toBeInTheDocument();
    await user.click(within(modal).getByRole("radio", { name: "5 stars" }));
    await user.click(saveBtn);
    await waitFor(() =>
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/v1/library/watches",
        expect.objectContaining({ method: "POST" }),
      ),
    );
  });

  it("preserves search text across chip toggles, counts 4+ in Filters badge, and drops format-badge tabIndex (US-0096)", async () => {
    const user = userEvent.setup();
    const updates: WatchFilters[] = [];

    function Harness() {
      const [filters, setFilters] = useState<WatchFilters>({ min_rating: 4 });
      return (
        <div>
          <WatchFormatBadge format="theater" />
          <LibraryFilterBar
            filters={filters}
            hasActiveFilters
            onFiltersChange={(next) => {
              updates.push(next);
              setFilters(next);
            }}
            onClearFilters={() => setFilters({})}
          />
        </div>
      );
    }

    render(<Harness />);

    expect(screen.getByRole("img", { name: "Watched in Theater" })).not.toHaveAttribute("tabindex");
    expect(screen.getByRole("button", { name: /Filters · 1/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search watched library"), "dune");
    await user.click(screen.getByRole("button", { name: /♥ Favorites/i }));

    await waitFor(() =>
      expect(updates.at(-1)).toMatchObject({
        q: "dune",
        favorites_only: true,
        min_rating: 4,
      }),
    );
  });
});
