import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useDialogLifecycle, type ReturnFocusTarget } from "../hooks/useDialogLifecycle";
import { useExitPresence, setInertOnElement } from "../hooks/useExitPresence";
import { AnimatedAccordion } from "./AnimatedAccordion";
import { LoadingSpinner } from "./LoadingSpinner";
import { PosterArtwork } from "./PosterArtwork";
import { StarRating } from "./StarRating";
import { WatchEnrichmentFields, type WatchEnrichmentDraft } from "./WatchEnrichmentFields";

export type SelectedWatchMovie = {
  tmdb_id: number;
  title: string;
  year: number | null;
  poster_url: string | null;
  watch_count: number;
};

type Props = {
  open: boolean;
  movie: SelectedWatchMovie | null;
  rating: number;
  watchDate: string;
  maxDate: string;
  showDetails: boolean;
  enrichment: WatchEnrichmentDraft;
  saving: boolean;
  error: string | null;
  allowSwitchMovie?: boolean;
  returnFocusTo?: ReturnFocusTarget;
  onRatingChange: (rating: number) => void;
  onWatchDateChange: (date: string) => void;
  onToggleDetails: () => void;
  onEnrichmentChange: (next: WatchEnrichmentDraft) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
};

export function LogWatchModal({
  open,
  movie,
  rating,
  watchDate,
  maxDate,
  showDetails,
  enrichment,
  saving,
  error,
  allowSwitchMovie = true,
  returnFocusTo,
  onRatingChange,
  onWatchDateChange,
  onToggleDetails,
  onEnrichmentChange,
  onSubmit,
  onClose,
}: Props) {
  const titleId = useId();
  const modalRef = useRef<HTMLDivElement | null>(null);
  const firstStarRef = useRef<HTMLButtonElement | null>(null);
  const lastMovieRef = useRef<SelectedWatchMovie | null>(null);
  if (movie) {
    lastMovieRef.current = movie;
  }

  const isOpen = open && Boolean(movie);
  const { mounted, phase, isClosing } = useExitPresence(isOpen, 240);
  const activeMovie = isOpen ? movie : (movie ?? lastMovieRef.current);

  useDialogLifecycle({
    open: isOpen,
    onClose,
    disabled: saving,
    containerRef: modalRef,
    initialFocusRef: firstStarRef,
    returnFocusTo,
  });

  if (!mounted || !activeMovie) return null;

  const content = (
    <div
      ref={(el) => setInertOnElement(el, isClosing)}
      className="log-watch-backdrop"
      data-state={phase}
      aria-hidden={isClosing || undefined}
      style={isClosing ? { pointerEvents: "none" } : undefined}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving && !isClosing) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className="log-watch-modal"
        data-state={phase}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="log-watch-header">
          <div className="log-watch-movie">
            <PosterArtwork posterUrl={activeMovie.poster_url} title={activeMovie.title} size="md" />
            <div className="inline-selected-info">
              <h2 id={titleId} className="log-watch-title">
                {activeMovie.title}
                {activeMovie.year ? <span className="muted"> ({activeMovie.year})</span> : null}
              </h2>
              {activeMovie.watch_count > 0 && (
                <span className="badge">
                  Previously watched {activeMovie.watch_count}{" "}
                  {activeMovie.watch_count === 1 ? "time" : "times"}
                </span>
              )}
              {allowSwitchMovie && (
                <button
                  type="button"
                  className="btn-link"
                  disabled={saving}
                  onClick={onClose}
                >
                  Choose different movie
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            className="btn log-watch-close"
            aria-label="Close log watch dialog"
            disabled={saving}
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="inline-selected-form log-watch-form">
          <div
            className="log-watch-body"
            onFocusCapture={(e) => {
              const target = e.target;
              if (target instanceof HTMLElement && typeof target.scrollIntoView === "function") {
                target.scrollIntoView({ block: "nearest" });
              }
            }}
          >
            {error && (
              <div className="error-banner" role="alert">
                {error}
              </div>
            )}

            <div className="log-watch-controls">
              <div className="field-row">
                <span className="muted">Your Rating</span>
                <StarRating
                  value={rating}
                  onChange={onRatingChange}
                  size="lg"
                  label="Your rating"
                  firstRadioRef={firstStarRef}
                />
              </div>

              <label className="field-row">
                <span className="muted">Watch Date</span>
                <input
                  type="date"
                  className="input"
                  value={watchDate}
                  max={maxDate}
                  onChange={(e) => onWatchDateChange(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="log-watch-details-row">
              <button
                type="button"
                className="btn"
                aria-expanded={showDetails}
                disabled={saving}
                onClick={onToggleDetails}
              >
                {showDetails ? "− Hide details" : "+ Add details"}
              </button>
            </div>

            <AnimatedAccordion open={showDetails}>
              <WatchEnrichmentFields
                draft={enrichment}
                disabled={saving}
                onChange={onEnrichmentChange}
              />
            </AnimatedAccordion>
          </div>

          <div className="log-watch-footer">
            <button type="button" className="btn" disabled={saving} onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || rating < 1}
            >
              {saving ? <LoadingSpinner size="sm" label="Saving..." inline /> : "Save Watch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
