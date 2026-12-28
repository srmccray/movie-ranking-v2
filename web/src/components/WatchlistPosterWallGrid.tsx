import type { WatchlistItem } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  items: WatchlistItem[];
  loading: boolean;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
};

export function WatchlistPosterWallGrid({ items, loading, onInspectMovie }: Props) {
  return (
    <div
      className={`poster-wall-grid ${loading ? "grid-busy" : ""}`}
      aria-busy={loading}
      aria-label="Watchlist poster wall"
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className="poster-wall-tile"
          aria-label={`Inspect ${item.title}${item.year ? ` (${item.year})` : ""}`}
          onClick={(e) => onInspectMovie(item.movie_id, e.currentTarget)}
        >
          <PosterArtwork
            posterUrl={item.poster_url}
            title={item.title}
            size="wall"
          />
          <span
            className={`poster-wall-rating ${item.is_watched ? "" : "badge-accent"}`}
            aria-hidden="true"
          >
            {item.is_watched ? `${item.current_rating} ★` : "On Watchlist"}
          </span>
          <div className="poster-wall-overlay">
            <strong>{item.title}</strong>
            <span className="muted">
              {item.year ? `${item.year}` : ""}
              {(item.recommended_by?.length ?? 0) > 0
                ? `${item.year ? " · " : ""}By ${(item.recommended_by ?? []).join(", ")}`
                : ""}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}
