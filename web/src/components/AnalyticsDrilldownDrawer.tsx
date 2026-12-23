import { useEffect, useId, useRef, useState } from "react";
import {
  api,
  type AnalyticsDrilldownResponse,
  type DrilldownKind,
  type MovieDetailResponse,
} from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieDetailDrawer } from "./MovieDetailDrawer";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  open: boolean;
  drilldown: AnalyticsDrilldownResponse | null;
  loading: boolean;
  error: string | null;
  returnFocusTo: HTMLElement | null;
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
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);
  const [movieDetail, setMovieDetail] = useState<MovieDetailResponse | null>(null);
  const [movieLoading, setMovieLoading] = useState(false);
  const [movieError, setMovieError] = useState<string | null>(null);
  const [navDirection, setNavDirection] = useState<"idle" | "push" | "pop">("idle");
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!open) {
      setSelectedMovieId(null);
      setMovieDetail(null);
      setMovieError(null);
      setNavDirection("idle");
    }
  }, [open]);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      closeBtnRef.current?.focus();
    } else if (!open && wasOpenRef.current) {
      returnFocusTo?.focus();
    }
    wasOpenRef.current = open;
  }, [open, returnFocusTo]);

  useEffect(() => {
    if (!open || selectedMovieId) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, selectedMovieId, onClose]);

  async function inspectFilm(movieId: string) {
    setNavDirection("push");
    setSelectedMovieId(movieId);
    setMovieDetail(null);
    setMovieLoading(true);
    setMovieError(null);
    try {
      const data = await api.getMovieDetail(movieId);
      setMovieDetail(data);
    } catch (err) {
      setMovieError(err instanceof Error ? err.message : "Failed to load movie details");
    } finally {
      setMovieLoading(false);
    }
  }

  if (!open) return null;

  if (selectedMovieId) {
    return (
      <MovieDetailDrawer
        open={open}
        detail={movieDetail}
        loading={movieLoading}
        error={movieError}
        returnFocusTo={returnFocusTo}
        backLabel={drilldown?.label ?? "List"}
        panelClassName={navDirection === "push" ? "is-pushing" : undefined}
        onBack={() => {
          setNavDirection("pop");
          setSelectedMovieId(null);
        }}
        onClose={onClose}
      />
    );
  }

  const canOpenInMovies =
    Boolean(onOpenInMovies) &&
    Boolean(drilldown) &&
    (drilldown?.kind === "genre" ||
      drilldown?.kind === "tag" ||
      drilldown?.kind === "rating" ||
      drilldown?.kind === "format" ||
      (drilldown?.kind === "companion" && drilldown.value !== "__solo__"));

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`drawer-panel ${navDirection === "pop" ? "is-popping" : ""}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="drawer-header">
          <div>
            <h2 id={titleId} className="drawer-title">
              {drilldown ? drilldown.label : "Analytics Breakdown"}
            </h2>
            {drilldown && <span className="badge">{scopeBadgeLabel(drilldown)}</span>}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn"
            aria-label="Close breakdown"
            onClick={onClose}
          >
            Close
          </button>
        </div>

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
                    onClick={() => void inspectFilm(item.movie_id)}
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
      </div>
    </div>
  );
}
