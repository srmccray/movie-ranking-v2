import { useEffect, useRef, type RefObject } from "react";
import type { ReturnFocusTarget } from "../../hooks/useDialogLifecycle";
import { AnimatedAccordion } from "../common/AnimatedAccordion";
import { DrawerShell } from "../common/DrawerShell";
import { LoadingSpinner } from "../common/LoadingSpinner";
import { LogWatchQuickControls } from "./LogWatchQuickControls";
import { PosterArtwork } from "../common/PosterArtwork";
import { StarRating } from "../common/StarRating";
import { WatchEnrichmentFields, type WatchEnrichmentDraft } from "./WatchEnrichmentFields";

export type SelectedWatchMovie = {
  tmdb_id: number;
  title: string;
  year: number | null;
  poster_url: string | null;
  watch_count: number;
  recommended_by?: string[];
};

type FormProps = {
  active: boolean;
  rating: number;
  watchDate: string;
  maxDate: string;
  showDetails: boolean;
  enrichment: WatchEnrichmentDraft;
  recommendedBy?: readonly string[];
  saving: boolean;
  error: string | null;
  firstStarRef: RefObject<HTMLButtonElement>;
  onRatingChange: (rating: number) => void;
  onWatchDateChange: (date: string) => void;
  onToggleDetails: () => void;
  onEnrichmentChange: (next: WatchEnrichmentDraft) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
};

export function LogWatchFormContent({
  active,
  rating,
  watchDate,
  maxDate,
  showDetails,
  enrichment,
  recommendedBy = [],
  saving,
  error,
  firstStarRef,
  onRatingChange,
  onWatchDateChange,
  onToggleDetails,
  onEnrichmentChange,
  onSubmit,
  onCancel,
}: FormProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const enteredRef = useRef(false);

  useEffect(() => {
    if (!active) {
      enteredRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      enteredRef.current = true;
    }, 360);
    return () => {
      window.clearTimeout(timer);
      enteredRef.current = false;
    };
  }, [active]);

  return (
    <form onSubmit={onSubmit} className="inline-selected-form log-watch-form">
      <div
        ref={bodyRef}
        className="log-watch-body"
        onFocusCapture={(e) => {
          if (!enteredRef.current) return;
          const target = e.target;
          const body = bodyRef.current;
          if (
            !body ||
            !(
              target instanceof HTMLInputElement ||
              target instanceof HTMLTextAreaElement ||
              target instanceof HTMLSelectElement
            )
          ) {
            return;
          }
          const bodyRect = body.getBoundingClientRect();
          const targetRect = target.getBoundingClientRect();
          const pad = 12;
          if (targetRect.bottom > bodyRect.bottom - pad) {
            body.scrollTop += targetRect.bottom - (bodyRect.bottom - pad);
          } else if (targetRect.top < bodyRect.top + pad) {
            body.scrollTop -= bodyRect.top + pad - targetRect.top;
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

          <div className="field-row">
            <span className="muted">Watch Date</span>
            {enrichment.hasExactDate ? (
              <input
                type="date"
                className="input"
                aria-label="Watch Date"
                value={watchDate}
                max={maxDate}
                onChange={(e) => onWatchDateChange(e.target.value)}
                required
              />
            ) : (
              <span className="badge">Seen previously</span>
            )}
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={!enrichment.hasExactDate}
                disabled={saving}
                onChange={(e) =>
                  onEnrichmentChange({ ...enrichment, hasExactDate: !e.target.checked })
                }
              />
              <span>Seen previously (no exact date)</span>
            </label>
          </div>
        </div>

        <LogWatchQuickControls
          enrichment={enrichment}
          recommendedBy={recommendedBy}
          disabled={saving}
          onEnrichmentChange={onEnrichmentChange}
        />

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
            showPrimaryControls={false}
            showPlatformAndAspects={false}
            showUndatedToggle={false}
            onChange={onEnrichmentChange}
          />
        </AnimatedAccordion>
      </div>

      <div className="log-watch-footer">
        <button type="button" className="btn" disabled={saving} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving || rating < 0.5}>
          {saving ? <LoadingSpinner size="sm" label="Saving..." inline /> : "Save Watch"}
        </button>
      </div>
    </form>
  );
}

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
  const firstStarRef = useRef<HTMLButtonElement | null>(null);
  const lastMovieRef = useRef<SelectedWatchMovie | null>(null);
  if (movie) {
    lastMovieRef.current = movie;
  }

  const isOpen = open && Boolean(movie);
  const activeMovie = isOpen ? movie : (movie ?? lastMovieRef.current);

  if (!activeMovie) return null;

  return (
    <DrawerShell
      open={isOpen}
      title={activeMovie.title}
      closeLabel="Close log watch dialog"
      closeButtonContent="✕"
      closeButtonClassName="btn log-watch-close"
      backdropClassName="drawer-backdrop-form"
      panelClassName="log-watch-drawer-panel"
      initialFocusRef={firstStarRef}
      returnFocusTo={returnFocusTo}
      closeDisabled={saving}
      onClose={onClose}
      headerContent={(titleId) => (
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
                <button type="button" className="btn-link" disabled={saving} onClick={onClose}>
                  Choose different movie
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    >
      <LogWatchFormContent
        active={isOpen}
        rating={rating}
        watchDate={watchDate}
        maxDate={maxDate}
        showDetails={showDetails}
        enrichment={enrichment}
        recommendedBy={activeMovie.recommended_by}
        saving={saving}
        error={error}
        firstStarRef={firstStarRef}
        onRatingChange={onRatingChange}
        onWatchDateChange={onWatchDateChange}
        onToggleDetails={onToggleDetails}
        onEnrichmentChange={onEnrichmentChange}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </DrawerShell>
  );
}
