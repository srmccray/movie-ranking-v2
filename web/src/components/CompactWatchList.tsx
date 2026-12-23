import type { api, WatchTile } from "../api/client";
import { CompactWatchRow } from "./CompactWatchRow";

type Props = {
  items: WatchTile[];
  loading: boolean;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
  onPatchWatch?: (
    watchId: string,
    entryId: string,
    payload: Parameters<typeof api.editWatch>[1],
  ) => Promise<void>;
  onRefresh: () => Promise<void>;
};

export function CompactWatchList({
  items,
  loading,
  onInspectMovie,
  onPatchWatch,
  onRefresh,
}: Props) {
  return (
    <div className={`compact-watch-list ${loading ? "grid-busy" : ""}`} aria-busy={loading}>
      {items.map((tile) => (
        <CompactWatchRow
          key={tile.watch_id}
          tile={tile}
          onInspectMovie={onInspectMovie}
          onPatchWatch={onPatchWatch}
          onRefresh={onRefresh}
        />
      ))}
    </div>
  );
}
