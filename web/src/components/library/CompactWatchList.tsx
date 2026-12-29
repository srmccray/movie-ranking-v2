import { useState } from "react";
import type { BulkEditWatchesPayload, EditWatchPayload, WatchTile } from "../../api/client";
import { useRangeSelection } from "../../hooks/useRangeSelection";
import { BulkWatchActionBar } from "./BulkWatchActionBar";
import { CompactWatchRow } from "./CompactWatchRow";

type Props = {
  items: WatchTile[];
  loading: boolean;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
  onPatchWatch?: (
    watchId: string,
    entryId: string,
    payload: EditWatchPayload,
  ) => Promise<void>;
  onBulkPatchWatches?: (payload: BulkEditWatchesPayload) => Promise<void>;
  onRefresh: () => Promise<void>;
};

export function CompactWatchList({
  items,
  loading,
  onInspectMovie,
  onPatchWatch,
  onBulkPatchWatches,
  onRefresh,
}: Props) {
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const visibleIds = items.map((t) => t.watch_id);
  const {
    selectedIds,
    targetIds,
    selectedCount,
    allSelected,
    toggleSelect,
    toggleAll: toggleAllLoaded,
    clearSelection,
  } = useRangeSelection(visibleIds);

  async function applyBulk(payload: Omit<BulkEditWatchesPayload, "watch_ids">) {
    if (targetIds.length === 0 || !onBulkPatchWatches) return;
    setBulkBusy(true);
    setBulkError(null);
    try {
      await onBulkPatchWatches({ ...payload, watch_ids: targetIds });
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : "Bulk update failed");
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className={`compact-watch-list ${loading ? "grid-busy" : ""}`} aria-busy={loading}>
      {onBulkPatchWatches && items.length > 0 && (
        <div className="compact-select-header">
          <label className="compact-select-all-label">
            <input
              type="checkbox"
              className="compact-select-checkbox"
              checked={allSelected}
              onChange={toggleAllLoaded}
            />
            <span className="muted">Select all loaded ({items.length})</span>
          </label>
        </div>
      )}

      {bulkError && (
        <div className="error-banner" role="status">
          {bulkError}
        </div>
      )}

      {onBulkPatchWatches && (
        <BulkWatchActionBar
          selectedCount={selectedCount}
          busy={bulkBusy}
          onApply={applyBulk}
          onClear={clearSelection}
        />
      )}

      {items.map((tile) => (
        <CompactWatchRow
          key={tile.watch_id}
          tile={tile}
          selected={selectedIds.has(tile.watch_id)}
          onToggleSelect={onBulkPatchWatches ? toggleSelect : undefined}
          onInspectMovie={onInspectMovie}
          onPatchWatch={onPatchWatch}
          onRefresh={onRefresh}
        />
      ))}
    </div>
  );
}
