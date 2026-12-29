import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompactWatchRow } from "../components/library/CompactWatchRow";
import { GenreRadarChart } from "../components/analytics/GenreRadarChart";
import { LogWatchModal } from "../components/library/LogWatchModal";
import { MovieDetailDrawer } from "../components/common/MovieDetailDrawer";
import { TopNavBar } from "../components/common/TopNavBar";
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
    has_exact_date: true,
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
          standoutAspects: [],
          hasExactDate: true,
          isFavorite: false,
          tagsText: "",
          watchedWithText: "",
          recommendedByText: "",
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

describe("Milestone 16 Wave 2 UX Fixes (US-0105..US-0106)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("holds Account popover mounted in data-state=closing for 160ms on close (US-0105)", () => {
    vi.useFakeTimers();
    const { container } = render(
      <TopNavBar
        tab="movies"
        identityLabel="sam@example.com"
        signingOut={false}
        onSelectTab={vi.fn()}
        onSignOut={vi.fn(async () => {})}
      />,
    );

    const accountBtn = screen.getByRole("button", { name: /Account menu/i });
    fireEvent.click(accountBtn);
    const popover = container.querySelector(".account-popover");
    expect(popover).toHaveAttribute("data-state", "open");

    fireEvent.click(accountBtn);
    expect(container.querySelector(".account-popover")).toHaveAttribute("data-state", "closing");

    act(() => {
      vi.advanceTimersByTime(159);
    });
    expect(container.querySelector(".account-popover")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2);
    });
    expect(container.querySelector(".account-popover")).toBeNull();
  });

  it("renders r=12 radar hit targets and triggers onSelectGenre from both label and hit circle (US-0106)", () => {
    const onSelectGenre = vi.fn();
    const { container } = render(
      <GenreRadarChart
        genres={[
          { genre_id: 878, genre_name: "Sci-Fi", watch_count: 5, average_rating: 4.5 },
          { genre_id: 18, genre_name: "Drama", watch_count: 3, average_rating: 4.0 },
          { genre_id: 35, genre_name: "Comedy", watch_count: 2, average_rating: 3.5 },
          { genre_id: 28, genre_name: "Action", watch_count: 1, average_rating: 3.0 },
          { genre_id: 27, genre_name: "Horror", watch_count: 0, average_rating: 0 },
        ]}
        totalWatches={11}
        onSelectGenre={onSelectGenre}
      />,
    );

    const hitCircle = screen.getByTestId("radar-hit-878");
    expect(hitCircle).toHaveAttribute("r", "12");
    fireEvent.click(hitCircle);
    expect(onSelectGenre).toHaveBeenCalledWith(878, expect.any(HTMLElement));

    const dramaLabelBtn = container.querySelector(
      '.genre-radar-labels button[aria-label="Inspect Drama films"]',
    )!;
    fireEvent.click(dramaLabelBtn);
    expect(onSelectGenre).toHaveBeenCalledWith(18, expect.any(HTMLElement));
  });
});
