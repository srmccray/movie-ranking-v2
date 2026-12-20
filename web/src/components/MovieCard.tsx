import { useState } from "react";
import type { LibraryEntry } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";
import { StarRating } from "./StarRating";

type Props = {
  entry: LibraryEntry;
  onRewatch: (entry: LibraryEntry) => void;
  onHistory: (entry: LibraryEntry) => void;
  onDelete: (entryId: string) => Promise<void>;
};

function formatRuntime(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export function MovieCard({ entry, onRewatch, onHistory, onDelete }: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const runtimeLabel = formatRuntime(entry.runtime_minutes);
  const metaParts = [
    entry.year ? String(entry.year) : null,
    entry.genre_names.slice(0, 2).join(" / ") || null,
    runtimeLabel,
  ].filter(Boolean);

  return (
    <article className="card movie-card-visual">
      <PosterArtwork posterUrl={entry.poster_url} title={entry.title} size="md" />
      <div className="movie-card-body">
        <div className="movie-card-top">
          <h3 className="card-title">{entry.title}</h3>
          {metaParts.length > 0 && <div className="muted">{metaParts.join(" · ")}</div>}
          {entry.director && <div className="muted">Dir. {entry.director}</div>}
        </div>

        <div className="header-actions">
          <StarRating value={entry.current_rating} readonly size="sm" />
          <span className="rating-pill">{entry.current_rating} / 5</span>
          <span className="badge">
            {entry.watch_count} {entry.watch_count === 1 ? "watch" : "watches"}
          </span>
          <span className="muted">Last: {entry.last_watched_at.slice(0, 10)}</span>
        </div>

        <div className="header-actions movie-card-actions">
          <button type="button" className="btn btn-primary" onClick={() => onRewatch(entry)}>
            Log Rewatch
          </button>
          <button type="button" className="btn" onClick={() => onHistory(entry)}>
            History
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  await onDelete(entry.id);
                }}
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
              <button
                type="button"
                className="btn"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
