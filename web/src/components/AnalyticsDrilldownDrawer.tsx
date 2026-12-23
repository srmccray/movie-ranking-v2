import { useCallback, useEffect, useRef, useState } from "react";
import type { AnalyticsDrilldownResponse, DrilldownKind } from "../api/client";
import type { ReturnFocusTarget } from "../hooks/useDialogLifecycle";
import { useMovieDetailInspector } from "../hooks/useMovieDetailInspector";
import { canDrilldownOpenInMovies } from "../utils/drilldownFilters";
import { PosterCalloutButton } from "./AnalyticsPrimitives";
import { DrawerShell } from "./DrawerShell";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieDetailDrawer } from "./MovieDetailDrawer";

type Props = {
  open: boolean;
  drilldown: AnalyticsDrilldownResponse | null;
  loading: boolean;
  error: string | null;
  returnFocusTo: ReturnFocusTarget;
  onOpenInMovies?: (kind: DrilldownKind, value: string) => void;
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
  onLibraryMutated,
  onClose,
}: Props) {
  const [navDirection, setNavDirection] = useState<"idle" | "push" | "pop">("idle");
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
      savedScrollTopRef.current = 0;
      shouldRestoreListRef.current = false;
    }
  }, [open, closeInspector]);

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
    canDrilldownOpenInMovies(activeDrilldown?.kind, activeDrilldown?.value);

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
          <div className="drilldown-kpi-row">
            <div className="card analytics-kpi-card">
              <span className="muted">Watches</span>
              <strong>{activeDrilldown.total_watches}</strong>
            </div>
            <div className="card analytics-kpi-card">
              <span className="muted">Unique Films</span>
              <strong>{activeDrilldown.unique_movies}</strong>
            </div>
            <div className="card analytics-kpi-card">
              <span className="muted">Avg Rating</span>
              <strong>
                {activeDrilldown.total_watches > 0
                  ? `${activeDrilldown.average_rating.toFixed(2)} ★`
                  : "—"}
              </strong>
            </div>
          </div>

          {activeDrilldown.items.length === 0 ? (
            <p className="muted">No watched films matched in this time scope.</p>
          ) : (
            <div className="calibration-grid">
              {activeDrilldown.items.map((item) => (
                <PosterCalloutButton
                  key={item.movie_id}
                  posterUrl={item.poster_url}
                  posterTitle={item.title}
                  title={`${item.title}${item.year ? ` (${item.year})` : ""}${item.is_favorite ? " ♥" : ""}`}
                  meta={`${item.watches} ${item.watches === 1 ? "watch" : "watches"} · ${item.average_rating.toFixed(1)} ★ · Last ${item.last_watched_date}`}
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
        </div>
      )}
    </DrawerShell>
  );
}
