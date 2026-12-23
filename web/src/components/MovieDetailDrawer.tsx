import { useRef, type RefObject } from "react";
import type { MovieDetailResponse } from "../api/client";
import { formatRuntime } from "../constants";
import type { ReturnFocusTarget } from "../hooks/useDialogLifecycle";
import { DrawerShell } from "./DrawerShell";
import { LoadingSpinner } from "./LoadingSpinner";
import { PosterArtwork } from "./PosterArtwork";
import { WatchPillsRow } from "./WatchPillsRow";

type Props = {
  open: boolean;
  detail: MovieDetailResponse | null;
  loading: boolean;
  error: string | null;
  returnFocusTo: ReturnFocusTarget;
  backLabel?: string;
  panelClassName?: string;
  panelRef?: RefObject<HTMLDivElement>;
  onBack?: () => void;
  onEscape?: () => void;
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

export function MovieDetailDrawer({
  open,
  detail,
  loading,
  error,
  returnFocusTo,
  backLabel,
  panelClassName,
  panelRef,
  onBack,
  onEscape,
  onClose,
}: Props) {
  const lastDetailRef = useRef<MovieDetailResponse | null>(null);
  if (detail) {
    lastDetailRef.current = detail;
  }
  const activeDetail = open ? detail : (detail ?? lastDetailRef.current);
  const budgetLabel = formatCurrency(activeDetail?.budget);
  const revenueLabel = formatCurrency(activeDetail?.revenue);
  const runtimeLabel = formatRuntime(activeDetail?.runtime_minutes);

  return (
    <DrawerShell
      open={open}
      title={
        activeDetail
          ? `${activeDetail.title}${activeDetail.year ? ` (${activeDetail.year})` : ""}`
          : "Movie Details"
      }
      closeLabel="Close movie details"
      panelClassName={panelClassName}
      panelRef={panelRef}
      returnFocusTo={returnFocusTo}
      headerLeading={
        onBack ? (
          <button type="button" className="btn" onClick={onBack}>
            ← Back to {backLabel ?? "list"}
          </button>
        ) : undefined
      }
      onEscape={onEscape}
      onClose={onClose}
    >

        {loading && !activeDetail && (
          <div className="loading-state-card" aria-busy="true">
            <LoadingSpinner size="md" label="Loading movie details..." />
          </div>
        )}

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        {activeDetail && (
          <div className="drawer-content">
            {activeDetail.backdrop_url && (
              <div className="drawer-backdrop-banner">
                <img
                  src={activeDetail.backdrop_url}
                  alt={`${activeDetail.title} backdrop`}
                  className="drawer-backdrop-img"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            )}

            <div className="drawer-hero">
              <PosterArtwork posterUrl={activeDetail.poster_url} title={activeDetail.title} size="md" />
              <div className="drawer-hero-meta">
                {activeDetail.tagline && <p className="drawer-tagline">“{activeDetail.tagline}”</p>}
                <div className="header-actions">
                  {activeDetail.is_favorite && <span className="badge rating-pill">♥ Favorite</span>}
                  {activeDetail.genre_names.map((g) => (
                    <span key={g} className="badge">
                      {g}
                    </span>
                  ))}
                  {runtimeLabel && <span className="badge">{runtimeLabel}</span>}
                  {activeDetail.original_language && (
                    <span className="badge">{activeDetail.original_language.toUpperCase()}</span>
                  )}
                  {(activeDetail.tags ?? []).length > 0 && (
                    <WatchPillsRow showFormat={false} tags={activeDetail.tags} />
                  )}
                </div>
                {activeDetail.director && (
                  <p className="muted" style={{ margin: 0 }}>
                    <strong>Director:</strong> {activeDetail.director}
                  </p>
                )}
                {activeDetail.vote_average !== null && activeDetail.vote_average !== undefined && (
                  <p className="muted" style={{ margin: 0 }}>
                    <strong>TMDB Score:</strong> {activeDetail.vote_average.toFixed(1)} / 10
                    {activeDetail.vote_count ? ` (${activeDetail.vote_count.toLocaleString()} votes)` : ""}
                  </p>
                )}
                {activeDetail.imdb_url && (
                  <a
                    href={activeDetail.imdb_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-link"
                  >
                    View on IMDb
                  </a>
                )}
              </div>
            </div>

            {activeDetail.overview && (
              <div>
                <h3 className="drawer-section-heading">Synopsis</h3>
                <p className="drawer-overview">{activeDetail.overview}</p>
              </div>
            )}

            {(activeDetail.top_cast?.length ?? 0) > 0 && (
              <div>
                <h3 className="drawer-section-heading">Top Cast</h3>
                <div className="header-actions">
                  {(activeDetail.top_cast ?? []).map((actor) => (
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
                Watch History ({activeDetail.watch_count})
              </h3>
              <ul className="drawer-watch-list">
                {activeDetail.watches.map((w, idx) => (
                  <li key={w.id} className="drawer-watch-row">
                    <div>
                      <div>
                        Watch #{activeDetail.watches.length - idx} · {w.watched_at.slice(0, 10)}
                        <WatchPillsRow
                          watchFormat={w.watch_format}
                          wouldNotRewatch={w.would_not_rewatch}
                          watchedWith={w.watched_with}
                          showTags={false}
                          inlineMargin
                        />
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
    </DrawerShell>
  );
}
