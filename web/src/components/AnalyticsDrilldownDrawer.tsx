import { useEffect, useState } from "react";
import type { AnalyticsDrilldownResponse, DrilldownKind } from "../api/client";
import { useDialogLifecycle, type ReturnFocusTarget } from "../hooks/useDialogLifecycle";
import { useMovieDetailInspector } from "../hooks/useMovieDetailInspector";
import { canDrilldownOpenInMovies } from "../utils/drilldownFilters";
import { DrawerShell } from "./DrawerShell";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieDetailDrawer } from "./MovieDetailDrawer";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  open: boolean;
  drilldown: AnalyticsDrilldownResponse | null;
  loading: boolean;
  error: string | null;
  returnFocusTo: ReturnFocusTarget;
  onOpenInMovies?: (kind: DrilldownKind, value: string) => void;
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
  onClose,
}: Props) {
  const [navDirection, setNavDirection] = useState<"idle" | "push" | "pop">("idle");
  const {
    selectedMovieId,
    detail: movieDetail,
    loading: movieLoading,
    error: movieError,
    inspectMovie,
    clearSelection,
    closeInspector,
  } = useMovieDetailInspector();

  useEffect(() => {
    if (!open) {
      closeInspector();
      setNavDirection("idle");
    }
  }, [open, closeInspector]);

  useDialogLifecycle({
    open,
    onClose,
    escapeEnabled: !selectedMovieId,
    returnFocusTo,
  });

  if (!open) return null;

  if (selectedMovieId) {
    return (
      <MovieDetailDrawer
        open={open}
        detail={movieDetail}
        loading={movieLoading}
        error={movieError}
        returnFocusTo={null}
        backLabel={drilldown?.label ?? "List"}
        panelClassName={navDirection === "push" ? "is-pushing" : undefined}
        onBack={() => {
          setNavDirection("pop");
          clearSelection();
        }}
        onClose={onClose}
      />
    );
  }

  const canOpenInMovies =
    Boolean(onOpenInMovies) && canDrilldownOpenInMovies(drilldown?.kind, drilldown?.value);

  return (
    <DrawerShell
      open={open}
      title={drilldown ? drilldown.label : "Analytics Breakdown"}
      closeLabel="Close breakdown"
      panelClassName={navDirection === "pop" ? "is-popping" : undefined}
      headerMeta={drilldown ? <span className="badge">{scopeBadgeLabel(drilldown)}</span> : undefined}
      escapeEnabled={false}
      onClose={onClose}
    >
      {loading && !drilldown && (
        <div className="loading-state-card" aria-busy="true">
          <LoadingSpinner size="md" label="Loading matching films..." />
        </div>
      )}

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      {drilldown && (
        <div className="drawer-content">
          <div className="drilldown-kpi-row">
            <div className="card analytics-kpi-card">
              <span className="muted">Watches</span>
              <strong>{drilldown.total_watches}</strong>
            </div>
            <div className="card analytics-kpi-card">
              <span className="muted">Unique Films</span>
              <strong>{drilldown.unique_movies}</strong>
            </div>
            <div className="card analytics-kpi-card">
              <span className="muted">Avg Rating</span>
              <strong>
                {drilldown.total_watches > 0 ? `${drilldown.average_rating.toFixed(2)} ★` : "—"}
              </strong>
            </div>
          </div>

          {drilldown.items.length === 0 ? (
            <p className="muted">No watched films matched in this time scope.</p>
          ) : (
            <div className="calibration-grid">
              {drilldown.items.map((item) => (
                <button
                  key={item.movie_id}
                  type="button"
                  className="deep-dive-poster-btn"
                  aria-label={`Inspect ${item.title}`}
                  onClick={(e) => {
                    setNavDirection("push");
                    void inspectMovie(item.movie_id, e.currentTarget);
                  }}
                >
                  <PosterArtwork posterUrl={item.poster_url} title={item.title} size="sm" />
                  <div className="deep-dive-poster-meta">
                    <strong>
                      {item.title}
                      {item.year ? ` (${item.year})` : ""}
                      {item.is_favorite ? " ♥" : ""}
                    </strong>
                    <span className="muted">
                      {item.watches} {item.watches === 1 ? "watch" : "watches"} ·{" "}
                      {item.average_rating.toFixed(1)} ★ · Last {item.last_watched_date}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {canOpenInMovies && drilldown && onOpenInMovies && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                onClose();
                onOpenInMovies(drilldown.kind, drilldown.value);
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
