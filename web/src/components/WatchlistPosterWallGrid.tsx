import type { WatchlistItem } from "../api/client";
import { formatRating } from "../constants";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  items: WatchlistItem[];
  loading: boolean;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
};

export function WatchlistPosterWallGrid({ items, loading, onInspectMovie }: Props) {
  return (
    <div
      className={`poster-wall-grid ${loading ? "grid-busy" : ""}`.trim()}
      aria-busy={loading}
      aria-label="Watchlist poster wall"
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className="poster-wall-card"
          aria-label={`Inspect ${item.title}${item.year ? ` (${item.year})` : ""}`}
          onClick={(e) => onInspectMovie(item.movie_id, e.currentTarget)}
        >
          <div className="poster-wall-media">
            <PosterArtwork posterUrl={item.poster_url} title={item.title} size="wall" />
            {item.is_watched && (item.current_rating != null || item.is_favorite) && (
              <div className="poster-wall-badges">
                {item.current_rating != null && (
                  <span className="poster-wall-pill">{formatRating(item.current_rating)} ★</span>
                )}
                {item.is_favorite && (
                  <span className="poster-wall-pill" aria-label="Favorite">
                    ♥
                  </span>
                )}
              </div>
            )}
          </div>
          <span className="poster-wall-title">{item.title}</span>
        </button>
      ))}
    </div>
  );
}
