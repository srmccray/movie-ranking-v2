import { useEffect, useId, useRef } from "react";
import type { MovieDetailResponse } from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";
import { PosterArtwork } from "./PosterArtwork";
import { sortPillsAlphabetically } from "./WatchEnrichmentFields";
import { WatchFormatBadge } from "./WatchFormatIcon";

type Props = {
  open: boolean;
  detail: MovieDetailResponse | null;
  loading: boolean;
  error: string | null;
  returnFocusTo: HTMLElement | null;
  backLabel?: string;
  panelClassName?: string;
  onBack?: () => void;
  onClose: () => void;
};

function formatCurrency(amount: number | null | undefined): string | null {
  if (!amount || amount <= 0) return null;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatRuntime(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export function MovieDetailDrawer({
  open,
  detail,
  loading,
  error,
  returnFocusTo,
  backLabel,
  panelClassName,
  onBack,
  onClose,
}: Props) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      closeBtnRef.current?.focus();
    } else if (!open && wasOpenRef.current) {
      returnFocusTo?.focus();
    }
    wasOpenRef.current = open;
  }, [open, returnFocusTo]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const budgetLabel = formatCurrency(detail?.budget);
  const revenueLabel = formatCurrency(detail?.revenue);
  const runtimeLabel = formatRuntime(detail?.runtime_minutes);

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`drawer-panel ${panelClassName ?? ""}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="drawer-header">
          <div className="header-actions">
            {onBack && (
              <button type="button" className="btn" onClick={onBack}>
                ← Back to {backLabel ?? "list"}
              </button>
            )}
            <h2 id={titleId} className="drawer-title">
              {detail ? `${detail.title}${detail.year ? ` (${detail.year})` : ""}` : "Movie Details"}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn"
            aria-label="Close movie details"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        {loading && !detail && (
          <div className="loading-state-card" aria-busy="true">
            <LoadingSpinner size="md" label="Loading movie details..." />
          </div>
        )}

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        {detail && (
          <div className="drawer-content">
            {detail.backdrop_url && (
              <div className="drawer-backdrop-banner">
                <img
                  src={detail.backdrop_url}
                  alt={`${detail.title} backdrop`}
                  className="drawer-backdrop-img"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            )}

            <div className="drawer-hero">
              <PosterArtwork posterUrl={detail.poster_url} title={detail.title} size="md" />
              <div className="drawer-hero-meta">
                {detail.tagline && <p className="drawer-tagline">“{detail.tagline}”</p>}
                <div className="header-actions">
                  {detail.is_favorite && <span className="badge rating-pill">♥ Favorite</span>}
                  {detail.genre_names.map((g) => (
                    <span key={g} className="badge">
                      {g}
                    </span>
                  ))}
                  {runtimeLabel && <span className="badge">{runtimeLabel}</span>}
                  {detail.original_language && (
                    <span className="badge">{detail.original_language.toUpperCase()}</span>
                  )}
                  {(detail.tags ?? []).map((tag) => (
                    <span key={tag} className="badge tag-pill">
                      #{tag}
                    </span>
                  ))}
                </div>
                {detail.director && (
                  <p className="muted" style={{ margin: 0 }}>
                    <strong>Director:</strong> {detail.director}
                  </p>
                )}
                {detail.vote_average !== null && detail.vote_average !== undefined && (
                  <p className="muted" style={{ margin: 0 }}>
                    <strong>TMDB Score:</strong> {detail.vote_average.toFixed(1)} / 10
                    {detail.vote_count ? ` (${detail.vote_count.toLocaleString()} votes)` : ""}
                  </p>
                )}
                {detail.imdb_url && (
                  <a
                    href={detail.imdb_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-link"
                  >
                    View on IMDb
                  </a>
                )}
              </div>
            </div>

            {detail.overview && (
              <div>
                <h3 className="drawer-section-heading">Synopsis</h3>
                <p className="drawer-overview">{detail.overview}</p>
              </div>
            )}

            {(detail.top_cast?.length ?? 0) > 0 && (
              <div>
                <h3 className="drawer-section-heading">Top Cast</h3>
                <div className="header-actions">
                  {(detail.top_cast ?? []).map((actor) => (
                    <span key={actor} className="badge">
                      {actor}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(budgetLabel || revenueLabel) && (
              <div className="drawer-financials">
                {budgetLabel && (
                  <div className="card">
                    <span className="muted">Budget</span>
                    <strong>{budgetLabel}</strong>
                  </div>
                )}
                {revenueLabel && (
                  <div className="card">
                    <span className="muted">Box Office</span>
                    <strong>{revenueLabel}</strong>
                  </div>
                )}
              </div>
            )}

            <div>
              <h3 className="drawer-section-heading">
                Watch History ({detail.watch_count})
              </h3>
              <ul className="drawer-watch-list">
                {detail.watches.map((w, idx) => (
                  <li key={w.id} className="drawer-watch-row">
                    <div>
                      <div>
                        Watch #{detail.watches.length - idx} · {w.watched_at.slice(0, 10)}
                        <WatchFormatBadge format={w.watch_format} style={{ marginLeft: 8 }} />
                        {w.would_not_rewatch && (
                          <span className="badge one-done-pill" style={{ marginLeft: 6 }}>
                            One &amp; Done
                          </span>
                        )}
                        {sortPillsAlphabetically(w.watched_with).map((person) => (
                          <span
                            key={person}
                            className="badge companion-pill"
                            style={{ marginLeft: 6 }}
                          >
                            👤 {person}
                          </span>
                        ))}
                      </div>
                      {w.notes && <p className="watch-note-preview" style={{ marginTop: 4 }}>{w.notes}</p>}
                    </div>
                    <span className="rating-pill">{w.rating} ★</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
