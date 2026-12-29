import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { api, type MovieDetailResponse } from "../../api/client";
import { formatRuntime } from "../../constants";
import type { ReturnFocusTarget } from "../../hooks/useDialogLifecycle";
import { useLogWatchComposer } from "../../hooks/useLogWatchComposer";
import { TMDB_GENRE_OPTIONS } from "../../utils/genreRadar";
import { DrawerShell } from "./DrawerShell";
import { LoadingSpinner } from "./LoadingSpinner";
import { LogWatchFormContent } from "../library/LogWatchModal";
import { MovieDetailSections, type DrawerFilterTarget } from "./MovieDetailSections";
import { PosterArtwork } from "./PosterArtwork";
import { WatchPillsRow } from "../library/WatchPillsRow";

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
  onRefreshMovie?: (movieId: string) => Promise<void>;
  onLibraryMutated?: () => Promise<void> | void;
  onFilterLink?: (link: DrawerFilterTarget) => void;
  onClose: () => void;
};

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
  onRefreshMovie,
  onLibraryMutated,
  onFilterLink,
  onClose,
}: Props) {
  const [favBusy, setFavBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rewatchMode, setRewatchMode] = useState(false);
  const firstStarRef = useRef<HTMLButtonElement | null>(null);
  const lastDetailRef = useRef<MovieDetailResponse | null>(null);
  if (detail) {
    lastDetailRef.current = detail;
  }
  const activeDetail = open ? detail : (detail ?? lastDetailRef.current);
  const runtimeLabel = formatRuntime(activeDetail?.runtime_minutes);

  const handleRewatchSaved = useCallback(
    async (savedMovieId: string) => {
      setRewatchMode(false);
      await onRefreshMovie?.(savedMovieId);
      await onLibraryMutated?.();
    },
    [onRefreshMovie, onLibraryMutated],
  );
  const rewatchComposer = useLogWatchComposer(handleRewatchSaved);

  useEffect(() => {
    if (!open) {
      setRewatchMode(false);
      rewatchComposer.closeAndReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function exitRewatchMode() {
    if (rewatchComposer.modalProps.saving) return;
    setRewatchMode(false);
    rewatchComposer.closeAndReset();
  }

  async function handleToggleFavorite() {
    if (!activeDetail || activeDetail.watches.length === 0 || favBusy) return;
    setFavBusy(true);
    setActionError(null);
    try {
      await api.editWatch(activeDetail.watches[0].id, {
        is_favorite: !activeDetail.is_favorite,
      });
      await onRefreshMovie?.(activeDetail.movie_id);
      await onLibraryMutated?.();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update favorite");
    } finally {
      setFavBusy(false);
    }
  }

  const inRewatchPush = rewatchMode && Boolean(rewatchComposer.modalProps.movie);
  const hasWatches = (activeDetail?.watches.length ?? 0) > 0;
  const isWatched = hasWatches || (activeDetail?.watch_count ?? 0) > 0;

  function triggerFilterLink(link: DrawerFilterTarget) {
    onClose();
    onFilterLink?.(link);
  }

  const handleRowMutated =
    onRefreshMovie || onLibraryMutated
      ? async () => {
          if (activeDetail) {
            await onRefreshMovie?.(activeDetail.movie_id);
          }
          await onLibraryMutated?.();
        }
      : undefined;

  return (
    <DrawerShell
      open={open}
      title={
        activeDetail
          ? `${activeDetail.title}${activeDetail.year ? ` (${activeDetail.year})` : ""}`
          : "Movie Details"
      }
      closeLabel={inRewatchPush ? "Close log watch dialog" : "Close movie details"}
      backdropClassName={inRewatchPush ? "drawer-backdrop-form" : undefined}
      panelClassName={inRewatchPush ? "log-watch-drawer-panel is-pushing" : panelClassName}
      panelRef={panelRef}
      initialFocusRef={inRewatchPush ? firstStarRef : undefined}
      closeDisabled={inRewatchPush && rewatchComposer.modalProps.saving}
      returnFocusTo={returnFocusTo}
      headerLeading={
        inRewatchPush ? (
          <button
            type="button"
            className="btn"
            disabled={rewatchComposer.modalProps.saving}
            onClick={exitRewatchMode}
          >
            ← Back to details
          </button>
        ) : onBack ? (
          <button type="button" className="btn" onClick={onBack}>
            ← Back to {backLabel ?? "list"}
          </button>
        ) : undefined
      }
      onEscape={inRewatchPush ? exitRewatchMode : onEscape}
      onClose={onClose}
    >
      {inRewatchPush && activeDetail ? (
        <LogWatchFormContent
          active={open && inRewatchPush}
          rating={rewatchComposer.modalProps.rating}
          watchDate={rewatchComposer.modalProps.watchDate}
          maxDate={rewatchComposer.modalProps.maxDate}
          showDetails={rewatchComposer.modalProps.showDetails}
          enrichment={rewatchComposer.modalProps.enrichment}
          recommendedBy={activeDetail.recommended_by}
          saving={rewatchComposer.modalProps.saving}
          error={rewatchComposer.modalProps.error}
          firstStarRef={firstStarRef}
          onRatingChange={rewatchComposer.modalProps.onRatingChange}
          onWatchDateChange={rewatchComposer.modalProps.onWatchDateChange}
          onToggleDetails={rewatchComposer.modalProps.onToggleDetails}
          onEnrichmentChange={rewatchComposer.modalProps.onEnrichmentChange}
          onSubmit={rewatchComposer.modalProps.onSubmit}
          onCancel={exitRewatchMode}
        />
      ) : (
        <>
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
                    {hasWatches && (
                      <button
                        type="button"
                        className={`btn btn-chip ${activeDetail.is_favorite ? "btn-active" : ""}`}
                        aria-label={
                          activeDetail.is_favorite
                            ? `Unfavorite ${activeDetail.title}`
                            : `Favorite ${activeDetail.title}`
                        }
                        aria-pressed={activeDetail.is_favorite}
                        disabled={favBusy}
                        onClick={() => void handleToggleFavorite()}
                      >
                        {activeDetail.is_favorite ? "♥ Favorite" : "♡ Favorite"}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-chip btn-primary"
                      onClick={(e) => {
                        rewatchComposer.openForMovie(
                          {
                            tmdb_id: activeDetail.tmdb_id,
                            title: activeDetail.title,
                            year: activeDetail.year ?? null,
                            poster_url: activeDetail.poster_url ?? null,
                            watch_count: activeDetail.watch_count,
                            recommended_by: activeDetail.recommended_by,
                          },
                          e.currentTarget,
                        );
                        setRewatchMode(true);
                      }}
                    >
                      {isWatched ? "+ Log Rewatch" : "+ Log Watch"}
                    </button>
                    {activeDetail.genre_names.map((g) => {
                      const genreOpt = TMDB_GENRE_OPTIONS.find(
                        (opt) => opt.name.toLowerCase() === g.toLowerCase(),
                      );
                      return onFilterLink && genreOpt ? (
                        <button
                          key={g}
                          type="button"
                          className="badge tag-pill-btn"
                          aria-label={`Filter movies by genre ${g}`}
                          onClick={() =>
                            triggerFilterLink({
                              target: "movies",
                              filters: { genre_id: genreOpt.id },
                            })
                          }
                        >
                          {g}
                        </button>
                      ) : (
                        <span key={g} className="badge">
                          {g}
                        </span>
                      );
                    })}
                    {runtimeLabel && <span className="badge">{runtimeLabel}</span>}
                    {activeDetail.original_language && (
                      <span className="badge">{activeDetail.original_language.toUpperCase()}</span>
                    )}
                    {(activeDetail.tags ?? []).length > 0 && (
                      <WatchPillsRow
                        showFormat={false}
                        tags={activeDetail.tags}
                        onTagClick={
                          onFilterLink
                            ? (tag) => triggerFilterLink({ target: "movies", filters: { tag } })
                            : undefined
                        }
                      />
                    )}
                  </div>
                  {activeDetail.director && (
                    <p className="muted" style={{ margin: 0 }}>
                      <strong>Director:</strong>{" "}
                      {onFilterLink ? (
                        <button
                          type="button"
                          className="btn-link"
                          aria-label={`Filter movies by director ${activeDetail.director}`}
                          onClick={() =>
                            triggerFilterLink({
                              target: "movies",
                              filters: { q: activeDetail.director! },
                            })
                          }
                        >
                          {activeDetail.director}
                        </button>
                      ) : (
                        activeDetail.director
                      )}
                    </p>
                  )}
                  {activeDetail.vote_average !== null && activeDetail.vote_average !== undefined && (
                    <p className="muted" style={{ margin: 0 }}>
                      <strong>TMDB Score:</strong> {activeDetail.vote_average.toFixed(1)} / 10
                      {activeDetail.vote_count
                        ? ` (${activeDetail.vote_count.toLocaleString()} votes)`
                        : ""}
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
                  {actionError && (
                    <div className="error-banner" role="alert">
                      {actionError}
                    </div>
                  )}
                </div>
              </div>

              <MovieDetailSections
                detail={activeDetail}
                onMutated={handleRowMutated}
                onFilterLink={onFilterLink ? triggerFilterLink : undefined}
              />
            </div>
          )}
        </>
      )}
    </DrawerShell>
  );
}
