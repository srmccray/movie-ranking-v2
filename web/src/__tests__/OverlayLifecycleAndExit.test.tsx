import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnimatedAccordion } from "../components/common/AnimatedAccordion";
import { AnalyticsDrilldownDrawer } from "../components/analytics/AnalyticsDrilldownDrawer";
import { DrawerShell } from "../components/common/DrawerShell";
import { LogWatchModal } from "../components/library/LogWatchModal";
import { TopNavBar } from "../components/common/TopNavBar";
import { useExitPresence } from "../hooks/useExitPresence";
import { makeMovieDetail, mockJsonResponse } from "./testHelpers";

function ExitProbe({ open }: { open: boolean }) {
  const { mounted, phase, isClosing } = useExitPresence(open, 240);
  if (!mounted) return <span data-testid="gone" />;
  return (
    <div data-testid="probe" data-state={phase} data-closing={String(isClosing)} />
  );
}

describe("Overlay Portals, Exit Choreography, Accordions & Focus Trapping (US-0089..0092, US-0101)", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
  });

  it("portals DrawerShell to document.body and traps Tab / Shift+Tab inside the panel", () => {
    const onClose = vi.fn();
    const { container } = render(
      <div className="view-stage">
        <DrawerShell open title="Details" closeLabel="Close details" onClose={onClose}>
          <button type="button">First action</button>
          <button type="button">Last action</button>
        </DrawerShell>
      </div>,
    );

    const dialog = screen.getByRole("dialog", { name: "Details" });
    expect(container.querySelector(".drawer-backdrop")).toBeNull();
    expect(dialog.parentElement?.parentElement).toBe(document.body);

    const closeBtn = screen.getByRole("button", { name: "Close details" });
    const lastBtn = screen.getByRole("button", { name: "Last action" });
    expect(closeBtn).toHaveFocus();

    lastBtn.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(closeBtn).toHaveFocus();

    closeBtn.focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(lastBtn).toHaveFocus();
  });

  it("transitions useExitPresence open -> closing -> closed and snaps under reduced motion", () => {
    vi.useFakeTimers();
    const { rerender } = render(<ExitProbe open />);
    expect(screen.getByTestId("probe")).toHaveAttribute("data-state", "open");

    rerender(<ExitProbe open={false} />);
    expect(screen.getByTestId("probe")).toHaveAttribute("data-state", "closing");
    expect(screen.getByTestId("probe")).toHaveAttribute("data-closing", "true");

    act(() => {
      vi.advanceTimersByTime(240);
    });
    expect(screen.getByTestId("gone")).toBeInTheDocument();

    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    rerender(<ExitProbe open />);
    rerender(<ExitProbe open={false} />);
    expect(screen.getByTestId("gone")).toBeInTheDocument();
  });

  it("animates AnimatedAccordion open/close and marks collapsed content inert", () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <AnimatedAccordion open={false}>
        <input aria-label="Hidden field" />
      </AnimatedAccordion>,
    );
    expect(screen.queryByLabelText("Hidden field")).not.toBeInTheDocument();

    rerender(
      <AnimatedAccordion open>
        <input aria-label="Hidden field" />
      </AnimatedAccordion>,
    );
    expect(screen.getByLabelText("Hidden field")).toBeInTheDocument();
    expect(document.querySelector(".accordion-shell")).not.toHaveClass("is-settled");
    act(() => {
      vi.advanceTimersByTime(220);
    });
    expect(document.querySelector(".accordion-shell")).toHaveClass("is-settled");

    rerender(
      <AnimatedAccordion open={false}>
        <input aria-label="Hidden field" />
      </AnimatedAccordion>,
    );
    const shell = document.querySelector(".accordion-shell");
    expect(shell).toHaveAttribute("data-state", "closing");
    expect(shell).not.toHaveClass("is-settled");
    expect(shell).toHaveAttribute("aria-hidden", "true");

    act(() => {
      vi.advanceTimersByTime(220);
    });
    expect(document.querySelector(".accordion-shell")).toBeNull();
  });

  it("portals LogWatchModal, focuses rating control first, and pins header/footer around body", () => {
    render(
      <LogWatchModal
        open
        movie={{ tmdb_id: 1, title: "Dune", year: 2021, poster_url: null, watch_count: 1 }}
        rating={0}
        watchDate="2026-12-23"
        maxDate="2026-12-23"
        showDetails={false}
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

    const dialog = screen.getByRole("dialog", { name: /Dune/i });
    expect(dialog.parentElement?.parentElement).toBe(document.body);
    expect(dialog.querySelector(".log-watch-header")).toBeInTheDocument();
    expect(dialog.querySelector(".log-watch-body")).toBeInTheDocument();
    expect(dialog.querySelector(".log-watch-footer")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "1 star" })).toHaveFocus();
  });

  it("pops back on Escape from pushed AnalyticsDrilldownDrawer movie and closes Account popover on blur", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url === "/api/v1/library/movies/m1") {
        return mockJsonResponse(makeMovieDetail());
      }
      return mockJsonResponse({}, 404);
    });

    const onClose = vi.fn();
    render(
      <>
        <TopNavBar
          tab="movies"
          identityLabel="sam@example.com"
          signingOut={false}
          onSelectTab={vi.fn()}
          onSignOut={vi.fn(async () => {})}
        />
        <AnalyticsDrilldownDrawer
          open
          loading={false}
          error={null}
          returnFocusTo={null}
          onClose={onClose}
          drilldown={{
            kind: "director",
            value: "Denis Villeneuve",
            label: "Denis Villeneuve",
            scope: "all",
            selected_year: null,
            total_watches: 1,
            unique_movies: 1,
            average_rating: 5,
            summary_kpis: [],
            secondary_items: [],
            items: [
              {
                movie_id: "m1",
                title: "Dune: Part Two",
                year: 2024,
                poster_url: null,
                watches: 1,
                latest_rating: 5,
                average_rating: 5,
                last_watched_date: "2026-12-01",
                is_favorite: true,
              },
            ],
          }}
        />
      </>,
    );

    const movieBtn = screen.getByRole("button", { name: /Inspect Dune: Part Two/i });
    fireEvent.click(movieBtn);
    expect(await screen.findByRole("button", { name: /← Back to Denis Villeneuve/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect(await screen.findByRole("dialog", { name: /Denis Villeneuve/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Account menu/i }));
    expect(screen.getByRole("region", { name: "Account details" })).toBeInTheDocument();
    const wrap = document.querySelector(".account-menu-wrap")!;
    fireEvent.blur(wrap, { relatedTarget: document.body });
    expect(screen.queryByRole("region", { name: "Account details" })).not.toBeInTheDocument();
  });
});
