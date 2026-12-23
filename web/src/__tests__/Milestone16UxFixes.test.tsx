import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompactWatchRow } from "../components/CompactWatchRow";
import { LogWatchModal } from "../components/LogWatchModal";
import { MovieDetailDrawer } from "../components/MovieDetailDrawer";
import type { WatchTile } from "../api/client";
import { makeMovieDetail, mockJsonResponse, setTestCsrfCookie } from "./testHelpers";

function makeTile(overrides: Partial<WatchTile> = {}): WatchTile {
  return {
    watch_id: "w_1",
    entry_id: "ent_1",
    movie_id: "mov_1",
    tmdb_id: 693134,
    title: "Dune: Part Two — An Extraordinarily Long Extended Edition Title",
    year: 2024,
    poster_url: null,
    genre_names: ["Science Fiction"],
    rating: 5,
    watched_at: "2026-12-01T12:00:00Z",
    source: "manual",
    watch_number: 1,
    total_watches: 1,
    notes: "Great IMAX sound",
    would_not_rewatch: false,
    watch_format: "theater",
    watched_with: [],
    is_favorite: false,
    tags: [],
    ...overrides,
  };
}

describe("Milestone 16 Wave 1 UX Fixes (US-0102..US-0104)", () => {
  beforeEach(() => {
    setTestCsrfCookie();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
    document.documentElement.style.removeProperty("--vv-height");
    document.documentElement.style.removeProperty("--vv-top");
  });

  it("renders LogWatchModal as a DrawerShell form flyout without calling scrollIntoView on focus (US-0102)", () => {
    vi.useFakeTimers();
    const scrollIntoViewSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewSpy;

    render(
      <LogWatchModal
        open
        movie={{ tmdb_id: 1, title: "Arrival", year: 2016, poster_url: null, watch_count: 0 }}
        rating={0}
        watchDate="2026-12-23"
        maxDate="2026-12-23"
        showDetails
        enrichment={{
          notes: "",
          wouldNotRewatch: false,
          watchFormat: "home",
          isFavorite: false,
          tagsText: "",
          watchedWithText: "",
        }}
        saving={false}
        error={null}
        onRatingChange={vi.fn()}
        onWatchDateChange={vi.fn()}
        onToggleDetails={vi.fn()}
        onEnrichmentChange={vi.fn()}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: /Arrival/i });
    expect(dialog).toHaveClass("drawer-panel", "log-watch-drawer-panel");
    expect(dialog.parentElement).toHaveClass("drawer-backdrop", "drawer-backdrop-form");
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(400);
    });
    const tagsInput = screen.getByLabelText("Tags");
    fireEvent.focus(tagsInput);
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();
  });

  it("pushes Log Rewatch in-place inside MovieDetailDrawer with Back navigation and zero stacked backdrops (US-0102)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      mockJsonResponse({ movie_id: "mov_1" }, 201) as unknown as Response,
    );
    render(
      <MovieDetailDrawer
        open
        detail={makeMovieDetail()}
        loading={false}
        error={null}
        returnFocusTo={null}
        onRefreshMovie={vi.fn(async () => {})}
        onLibraryMutated={vi.fn(async () => {})}
        onClose={vi.fn()}
      />,
    );

    expect(document.querySelectorAll(".drawer-backdrop")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "+ Log Rewatch" }));

    expect(document.querySelectorAll(".drawer-backdrop")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "← Back to details" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Watch" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "← Back to details" }));
    expect(screen.queryByRole("button", { name: "Save Watch" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ Log Rewatch" })).toBeInTheDocument();
  });

  it("places CompactWatchRow saving spinner icon-only in .compact-row-film instead of .compact-row-controls (US-0103)", async () => {
    let resolvePatch!: () => void;
    const onPatchWatch = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolvePatch = resolve;
        }),
    );

    const { container } = render(
      <CompactWatchRow
        tile={makeTile()}
        onInspectMovie={vi.fn()}
        onPatchWatch={onPatchWatch}
        onRefresh={vi.fn(async () => {})}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Favorite Dune/i }));
    const filmArea = container.querySelector(".compact-row-film")!;
    const controlsArea = container.querySelector(".compact-row-controls")!;

    await waitFor(() => expect(filmArea.querySelector('[role="status"]')).toBeInTheDocument());
    expect(controlsArea.querySelector('[role="status"]')).toBeNull();
    expect(filmArea.querySelector(".sr-only")).toHaveTextContent("Saving...");

    resolvePatch();
    await waitFor(() => expect(filmArea.querySelector('[role="status"]')).toBeNull());
  });
});
