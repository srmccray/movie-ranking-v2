import { useState } from "react";
import { api, type WatchTile } from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieCardDetails } from "./MovieCardDetails";
import { PosterArtwork } from "./PosterArtwork";
import { StarRating } from "./StarRating";

type Props = {
  tile: WatchTile;
  onUpdated: () => Promise<void>;
  onDelete: (watchId: string) => Promise<void>;
  onInspectMovie?: (movieId: string, triggerEl: HTMLElement) => void;
};

function formatRuntime(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export function MovieCard({ tile, onUpdated, onDelete, onInspectMovie }: Props) {
  const isoDate = tile.watched_at.slice(0, 10);
  const [editingDate, setEditingDate] = useState(false);
  const [draftDate, setDraftDate] = useState(isoDate);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runtimeLabel = formatRuntime(tile.runtime_minutes);
  const metaParts = [
    tile.year ? String(tile.year) : null,
    tile.genre_names.slice(0, 2).join(" / ") || null,
    runtimeLabel,
  ].filter(Boolean);

  async function handleRatingChange(nextRating: number) {
    setSaving(true);
    setError(null);
    try {
      await api.editWatch(tile.watch_id, { rating: nextRating });
      await onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update rating");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDate() {
    if (!draftDate) return;
    setSaving(true);
    setError(null);
    try {
      await api.editWatch(tile.watch_id, { watched_at: `${draftDate}T12:00:00Z` });
      setEditingDate(false);
      await onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update date");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleFavorite() {
    setSaving(true);
    setError(null);
    try {
      await api.editWatch(tile.watch_id, { is_favorite: !tile.is_favorite });
      await onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update favorite");
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="card movie-card-visual">
      {onInspectMovie ? (
        <button
          type="button"
          className="card-inspect-btn"
          aria-label={`Inspect details for ${tile.title}`}
          onClick={(e) => onInspectMovie(tile.movie_id, e.currentTarget)}
        >
          <PosterArtwork posterUrl={tile.poster_url} title={tile.title} size="md" />
        </button>
      ) : (
        <PosterArtwork posterUrl={tile.poster_url} title={tile.title} size="md" />
      )}
      <div className="movie-card-body">
        <div className="movie-card-top">
          <div className="header-actions">
            <h3 className="card-title">
              {onInspectMovie ? (
                <button
                  type="button"
                  className="card-inspect-btn"
                  onClick={(e) => onInspectMovie(tile.movie_id, e.currentTarget)}
                >
                  {tile.title}
                </button>
              ) : (
                tile.title
              )}
            </h3>
            {tile.watch_number > 1 && (
              <span className="badge">Rewatch #{tile.watch_number}</span>
            )}
            <button
              type="button"
              className={`btn btn-chip fav-btn ${tile.is_favorite ? "btn-active" : ""}`}
              aria-pressed={Boolean(tile.is_favorite)}
              aria-label={`Favorite ${tile.title}`}
              disabled={saving}
              onClick={() => void handleToggleFavorite()}
            >
              {tile.is_favorite ? "♥" : "♡"}
            </button>
          </div>
          {metaParts.length > 0 && <div className="muted">{metaParts.join(" · ")}</div>}
          {tile.director && <div className="muted">Dir. {tile.director}</div>}
        </div>

        <div className="header-actions">
          <StarRating
            value={tile.rating}
            onChange={handleRatingChange}
            size="sm"
            label={`Rating for ${tile.title} watched ${isoDate}`}
          />
          <span className="rating-pill">{tile.rating} / 5</span>
          {saving && !confirmDelete && <LoadingSpinner size="sm" label="Saving..." inline />}
        </div>

        <MovieCardDetails tile={tile} saving={saving} onUpdated={onUpdated} onError={setError} />

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        <div className="header-actions movie-card-actions">
          {!editingDate ? (
            <button
              type="button"
              className="btn-link"
              aria-label={`Edit watch date for ${tile.title}, currently ${isoDate}`}
              disabled={saving}
              onClick={() => {
                setDraftDate(isoDate);
                setEditingDate(true);
              }}
            >
              Watched {isoDate}
            </button>
          ) : (
            <div className="header-actions">
              <input
                type="date"
                className="input"
                aria-label={`Watch date for ${tile.title}`}
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                disabled={saving}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={handleSaveDate}
              >
                Save Date
              </button>
              <button
                type="button"
                className="btn"
                disabled={saving}
                onClick={() => setEditingDate(false)}
              >
                Cancel
              </button>
            </div>
          )}

          <div style={{ marginLeft: "auto" }} className="header-actions">
            {!confirmDelete ? (
              <button
                type="button"
                className="btn btn-danger"
                disabled={saving}
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    await onDelete(tile.watch_id);
                  }}
                >
                  {saving ? <LoadingSpinner size="sm" label="Deleting..." inline /> : "Confirm Delete"}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={saving}
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
