import type { WatchlistItem } from "../../api/client";
import { PosterWallTile } from "../library/PosterWallGrid";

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
        <PosterWallTile
          key={item.id}
          title={item.title}
          posterUrl={item.poster_url}
          ariaLabel={`Inspect ${item.title}${item.year ? ` (${item.year})` : ""}`}
          rating={item.is_watched ? item.current_rating : null}
          isFavorite={item.is_watched && item.is_favorite}
          onClick={(triggerEl) => onInspectMovie(item.movie_id, triggerEl)}
        />
      ))}
    </div>
  );
}
