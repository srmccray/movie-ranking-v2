import type { WatchTile } from "../api/client";
import { formatRating } from "../constants";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  items: WatchTile[];
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
};

export function PosterWallGrid({ items, onInspectMovie }: Props) {
  return (
    <div className="poster-wall-grid" aria-label="Poster wall">
      {items.map((tile) => (
        <button
          key={tile.watch_id}
          type="button"
          className="poster-wall-card"
          aria-label={`Inspect details for ${tile.title} (${tile.rating} stars)`}
          onClick={(e) => onInspectMovie(tile.movie_id, e.currentTarget)}
        >
          <div className="poster-wall-media">
            <PosterArtwork posterUrl={tile.poster_url} title={tile.title} size="wall" />
            <div className="poster-wall-badges">
              <span className="poster-wall-pill">{formatRating(tile.rating)} ★</span>
              {tile.is_favorite && (
                <span className="poster-wall-pill" aria-label="Favorite">
                  ♥
                </span>
              )}
            </div>
          </div>
          <span className="poster-wall-title">{tile.title}</span>
        </button>
      ))}
    </div>
  );
}
