import { useCallback, useState } from "react";
import type { api, BulkEditWatchesPayload, WatchTile } from "../api/client";
import { BulkWatchActionBar } from "./BulkWatchActionBar";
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
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [lastClickedId, setLastClickedId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const visibleIds = items.map((t) => t.watch_id);
  const selectedCount = visibleIds.filter((id) => selectedIds.has(id)).length;
  const allSelected = visibleIds.length > 0 && selectedCount === visibleIds.length;

  const toggleSelect = useCallback(
    (watchId: string, shiftKey: boolean) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (shiftKey && lastClickedId) {
          const a = visibleIds.indexOf(lastClickedId);
          const b = visibleIds.indexOf(watchId);
          if (a >= 0 && b >= 0) {
            const [lo, hi] = a <= b ? [a, b] : [b, a];
            const shouldSelect = !prev.has(watchId);
            for (let i = lo; i <= hi; i += 1) {
              if (shouldSelect) next.add(visibleIds[i]);
              else next.delete(visibleIds[i]);
            }
            return next;
          }
        }
        if (next.has(watchId)) next.delete(watchId);
        else next.add(watchId);
        return next;
      });
      setLastClickedId(watchId);
    },
    [lastClickedId, visibleIds],
  );

  function toggleAllLoaded() {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleIds));
    }
  }

  async function applyBulk(payload: Omit<BulkEditWatchesPayload, "watch_ids">) {
    const targetIds = visibleIds.filter((id) => selectedIds.has(id));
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
          onClear={() => setSelectedIds(new Set())}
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
