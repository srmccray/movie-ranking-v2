import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AnalyticsDrilldownResponse,
  DrilldownKind,
  WatchlistFilters,
} from "../../api/client";
import type { ReturnFocusTarget } from "../../hooks/useDialogLifecycle";
import { useMovieDetailInspector } from "../../hooks/useMovieDetailInspector";
import {
  canDrilldownOpenInMovies,
  resolveDrilldownWatchlistTarget,
} from "../../utils/drilldownFilters";
import { PosterCalloutButton } from "./AnalyticsPrimitives";
import { DrawerShell } from "../common/DrawerShell";
import { LoadingSpinner } from "../common/LoadingSpinner";
import { MovieDetailDrawer } from "../common/MovieDetailDrawer";

type Props = {
  open: boolean;
  drilldown: AnalyticsDrilldownResponse | null;
  loading: boolean;
  error: string | null;
  returnFocusTo: ReturnFocusTarget;
  onOpenInMovies?: (kind: DrilldownKind, value: string) => void;
  onOpenInWatchlist?: (filters: WatchlistFilters) => void;
  onLibraryMutated?: () => Promise<void> | void;
  onClose: () => void;
};

function scopeBadgeLabel(drilldown: AnalyticsDrilldownResponse): string {
  if (drilldown.scope === "year" && drilldown.selected_year !== null) {
    return String(drilldown.selected_year);
  }
  if (drilldown.scope === "rolling_12m") {
    return "Last 12 Months";
  }
  return "All-Time";
}

export function AnalyticsDrilldownDrawer({
  open,
  drilldown,
  loading,
  error,
  returnFocusTo,
  onOpenInMovies,
  onOpenInWatchlist,
  onLibraryMutated,
  onClose,
}: Props) {
  const [navDirection, setNavDirection] = useState<"idle" | "push" | "pop">("idle");
  const [ratingOrder, setRatingOrder] = useState<"desc" | "asc">("desc");
  const panelRef = useRef<HTMLDivElement | null>(null);
  const savedScrollTopRef = useRef(0);
  const lastMovieTriggerRef = useRef<HTMLElement | null>(null);
  const shouldRestoreListRef = useRef(false);
  const lastDrilldownRef = useRef<AnalyticsDrilldownResponse | null>(null);

  if (drilldown) {
    lastDrilldownRef.current = drilldown;
  }
  const activeDrilldown = open ? drilldown : (drilldown ?? lastDrilldownRef.current);

  const {
    selectedMovieId,
    detail: movieDetail,
    loading: movieLoading,
    error: movieError,
    inspectMovie,
    refreshMovie,
    clearSelection,
    closeInspector,
  } = useMovieDetailInspector();

  useEffect(() => {
    if (!open) {
      closeInspector();
      setNavDirection("idle");
      setRatingOrder("desc");
      savedScrollTopRef.current = 0;
      shouldRestoreListRef.current = false;
    }
  }, [open, closeInspector]);

  useEffect(() => {
    setRatingOrder("desc");
  }, [activeDrilldown?.kind, activeDrilldown?.value]);

  const handlePopBack = useCallback(() => {
    shouldRestoreListRef.current = true;
    setNavDirection("pop");
    clearSelection();
  }, [clearSelection]);

  useEffect(() => {
    if (!open || selectedMovieId || !shouldRestoreListRef.current) return;
    shouldRestoreListRef.current = false;
    if (panelRef.current) {
      panelRef.current.scrollTop = savedScrollTopRef.current;
    }
    const trigger = lastMovieTriggerRef.current;
    if (trigger && trigger.isConnected) {
      try {
        trigger.focus({ preventScroll: true });
      } catch {
        trigger.focus();
      }
    }
  }, [open, selectedMovieId]);

  if (selectedMovieId) {
    return (
      <MovieDetailDrawer
        open={open}
        detail={movieDetail}
        loading={movieLoading}
        error={movieError}
        returnFocusTo={returnFocusTo}
        panelRef={panelRef}
        backLabel={activeDrilldown?.label ?? "List"}
        panelClassName={navDirection === "push" ? "is-pushing" : undefined}
        onBack={handlePopBack}
        onEscape={handlePopBack}
        onRefreshMovie={refreshMovie}
        onLibraryMutated={onLibraryMutated}
        onClose={onClose}
      />
    );
  }

  const canOpenInMovies =
    Boolean(onOpenInMovies) &&
    (activeDrilldown?.items.length ?? 0) > 0 &&
    canDrilldownOpenInMovies(activeDrilldown?.kind, activeDrilldown?.value);
  const watchlistTarget = resolveDrilldownWatchlistTarget(
    activeDrilldown?.kind,
    activeDrilldown?.value,
  );
  const isRatingKpi = activeDrilldown?.kind === "kpi" && activeDrilldown.value === "avg_rating";
  const displayedItems =
    isRatingKpi && ratingOrder === "asc" && activeDrilldown
      ? [...activeDrilldown.items].sort(
          (a, b) => a.average_rating - b.average_rating || a.title.localeCompare(b.title),
        )
      : (activeDrilldown?.items ?? []);
  const summaryKpis =
    activeDrilldown && (activeDrilldown.summary_kpis?.length ?? 0) > 0
      ? activeDrilldown.summary_kpis!
      : activeDrilldown
        ? [
            { label: "Watches", value: String(activeDrilldown.total_watches) },
            { label: "Unique Films", value: String(activeDrilldown.unique_movies) },
            {
              label: "Avg Rating",
              value:
                activeDrilldown.total_watches > 0
                  ? `${activeDrilldown.average_rating.toFixed(2)} ★`
                  : "—",
            },
          ]
        : [];

  return (
    <DrawerShell
      open={open}
      title={activeDrilldown ? activeDrilldown.label : "Analytics Breakdown"}
      closeLabel="Close breakdown"
      panelRef={panelRef}
      panelClassName={navDirection === "pop" ? "is-popping" : undefined}
      headerMeta={
        activeDrilldown ? (
          <span className="badge">{scopeBadgeLabel(activeDrilldown)}</span>
        ) : undefined
      }
      returnFocusTo={returnFocusTo}
      onClose={onClose}
    >
      {loading && !activeDrilldown && (
        <div className="loading-state-card" aria-busy="true">
          <LoadingSpinner size="md" label="Loading matching films..." />
        </div>
      )}

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      {activeDrilldown && (
        <div className="drawer-content">
          {activeDrilldown.subtitle && (
            <p className="muted drilldown-subtitle">{activeDrilldown.subtitle}</p>
          )}
          <div className="drilldown-kpi-row">
            {summaryKpis.map((stat) => (
              <div key={stat.label} className="card analytics-kpi-card">
                <span className="muted">{stat.label}</span>
                <strong>{stat.value}</strong>
              </div>
            ))}
          </div>

          {isRatingKpi && displayedItems.length > 1 && (
            <div className="drilldown-sort-toggle" role="group" aria-label="Rating leaderboard order">
              <button
                type="button"
                className={`btn btn-chip ${ratingOrder === "desc" ? "btn-active" : ""}`}
                aria-pressed={ratingOrder === "desc"}
                onClick={() => setRatingOrder("desc")}
              >
                Highest First
              </button>
              <button
                type="button"
                className={`btn btn-chip ${ratingOrder === "asc" ? "btn-active" : ""}`}
                aria-pressed={ratingOrder === "asc"}
                onClick={() => setRatingOrder("asc")}
              >
                Lowest First
              </button>
            </div>
          )}

          {displayedItems.length === 0 ? (
            (activeDrilldown.secondary_items?.length ?? 0) > 0 ? null : (
              <p className="muted">No watched films matched in this time scope.</p>
            )
          ) : (
            <div className="calibration-grid">
              {displayedItems.map((item) => (
                <PosterCalloutButton
                  key={item.movie_id}
                  posterUrl={item.poster_url}
                  posterTitle={item.title}
                  title={`${item.title}${item.year ? ` (${item.year})` : ""}${item.is_favorite ? " ♥" : ""}`}
                  meta={
                    item.watches === 0
                      ? `Unwatched · Recommended ${item.last_watched_date}`
                      : `${item.watches} ${item.watches === 1 ? "watch" : "watches"} · ${item.average_rating.toFixed(1)} ★ · Last ${item.last_watched_date}`
                  }
                  subMeta={item.detail_meta ?? undefined}
                  ariaLabel={`Inspect ${item.title}`}
                  onClick={(el) => {
                    savedScrollTopRef.current = panelRef.current?.scrollTop ?? 0;
                    lastMovieTriggerRef.current = el;
                    setNavDirection("push");
                    void inspectMovie(item.movie_id, el);
                  }}
                />
              ))}
            </div>
          )}

          {(activeDrilldown.secondary_items?.length ?? 0) > 0 && (
            <div className="drawer-content">
              <h4 className="section-title">
                {activeDrilldown.secondary_label ?? "Suggested Films"}
              </h4>
              <div className="calibration-grid">
                {activeDrilldown.secondary_items!.map((item) => (
                  <PosterCalloutButton
                    key={item.movie_id}
                    posterUrl={item.poster_url}
                    posterTitle={item.title}
                    title={`${item.title}${item.year ? ` (${item.year})` : ""}${item.is_favorite ? " ♥" : ""}`}
                    meta={
                      item.watches === 0
                        ? `Unwatched · Recommended ${item.last_watched_date}`
                        : `${item.watches} ${item.watches === 1 ? "watch" : "watches"} · ${item.average_rating.toFixed(1)} ★ · Last ${item.last_watched_date}`
                    }
                    subMeta={item.detail_meta ?? undefined}
                    ariaLabel={`Inspect ${item.title}`}
                    onClick={(el) => {
                      savedScrollTopRef.current = panelRef.current?.scrollTop ?? 0;
                      lastMovieTriggerRef.current = el;
                      setNavDirection("push");
                      void inspectMovie(item.movie_id, el);
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="header-actions">
            {canOpenInMovies && activeDrilldown && onOpenInMovies && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  onOpenInMovies(activeDrilldown.kind, activeDrilldown.value);
                }}
              >
                Open in Movies →
              </button>
            )}
            {watchlistTarget && onOpenInWatchlist && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  onOpenInWatchlist(watchlistTarget);
                }}
              >
                Open in Watchlist →
              </button>
            )}
          </div>
        </div>
      )}
    </DrawerShell>
  );
}
