import type { WatchTile } from "../../api/client";
import { formatRating } from "../../constants";
import { PosterArtwork } from "../common/PosterArtwork";

export type PosterWallTileProps = {
  title: string;
  posterUrl: string | null;
  ariaLabel: string;
  rating?: number | null;
  isFavorite?: boolean;
  onClick: (triggerEl: HTMLElement) => void;
};

export function PosterWallTile({
  title,
  posterUrl,
  ariaLabel,
  rating,
  isFavorite,
  onClick,
}: PosterWallTileProps) {
  const hasBadges = rating != null || Boolean(isFavorite);
  return (
    <button
      type="button"
      className="poster-wall-card"
      aria-label={ariaLabel}
      onClick={(e) => onClick(e.currentTarget)}
    >
      <div className="poster-wall-media">
        <PosterArtwork posterUrl={posterUrl} title={title} size="wall" />
        {hasBadges && (
          <div className="poster-wall-badges">
            {rating != null && <span className="poster-wall-pill">{formatRating(rating)} ★</span>}
            {isFavorite && (
              <span className="poster-wall-pill" aria-label="Favorite">
                ♥
              </span>
            )}
          </div>
        )}
      </div>
      <span className="poster-wall-title">{title}</span>
    </button>
  );
}

type Props = {
  items: WatchTile[];
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
};

export function PosterWallGrid({ items, onInspectMovie }: Props) {
  return (
    <div className="poster-wall-grid" aria-label="Poster wall">
      {items.map((tile) => (
        <PosterWallTile
          key={tile.watch_id}
          title={tile.title}
          posterUrl={tile.poster_url}
          ariaLabel={`Inspect details for ${tile.title} (${tile.rating} stars)`}
          rating={tile.rating}
          isFavorite={tile.is_favorite}
          onClick={(triggerEl) => onInspectMovie(tile.movie_id, triggerEl)}
        />
      ))}
    </div>
  );
}
