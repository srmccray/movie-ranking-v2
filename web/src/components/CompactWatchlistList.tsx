import { useCallback, useState } from "react";
import type { BulkEditWatchlistPayload, WatchlistItem } from "../api/client";
import {
  BulkWatchlistActionBar,
  type BulkWatchlistOperation,
} from "./BulkWatchlistActionBar";
import { CompactWatchlistRow } from "./CompactWatchlistRow";

type Props = {
  items: WatchlistItem[];
  loading: boolean;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
  onLogWatch: (item: WatchlistItem, triggerEl: HTMLElement) => void;
  onBulkPatchWatchlist?: (payload: BulkEditWatchlistPayload) => Promise<void>;
  onUpdated: () => Promise<void>;
};

export function CompactWatchlistList({
  items,
  loading,
  onInspectMovie,
  onLogWatch,
  onBulkPatchWatchlist,
  onUpdated,
}: Props) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [lastClickedId, setLastClickedId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const visibleIds = items.map((item) => item.id);
  const selectedCount = visibleIds.filter((id) => selectedIds.has(id)).length;
  const allSelected = visibleIds.length > 0 && selectedCount === visibleIds.length;

  const toggleSelect = useCallback(
    (watchlistId: string, shiftKey: boolean) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (shiftKey && lastClickedId) {
          const a = visibleIds.indexOf(lastClickedId);
          const b = visibleIds.indexOf(watchlistId);
          if (a >= 0 && b >= 0) {
            const [lo, hi] = a <= b ? [a, b] : [b, a];
            const shouldSelect = !prev.has(watchlistId);
            for (let i = lo; i <= hi; i += 1) {
              if (shouldSelect) next.add(visibleIds[i]);
              else next.delete(visibleIds[i]);
            }
            return next;
          }
        }
        if (next.has(watchlistId)) next.delete(watchlistId);
        else next.add(watchlistId);
        return next;
      });
      setLastClickedId(watchlistId);
    },
    [lastClickedId, visibleIds],
  );

  function toggleAll() {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleIds));
    }
  }

  async function applyBulk(payload: BulkWatchlistOperation) {
    if (!onBulkPatchWatchlist) return;
    const ids = visibleIds.filter((id) => selectedIds.has(id));
    if (ids.length === 0) return;
    setBulkBusy(true);
    setBulkError(null);
    try {
      await onBulkPatchWatchlist({ delete: false, ...payload, watchlist_ids: ids });
      setSelectedIds(new Set());
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : "Bulk watchlist update failed");
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div
      className={`compact-watch-list ${loading ? "grid-busy" : ""}`.trim()}
      aria-busy={loading}
    >
      {onBulkPatchWatchlist && items.length > 0 && (
        <div className="compact-select-header">
          <label className="compact-select-all-label">
            <input
              type="checkbox"
              className="compact-select-checkbox"
              checked={allSelected}
              aria-label="Select all visible watchlist items"
              onChange={toggleAll}
            />
            <span className="muted">
              {selectedCount > 0
                ? `${selectedCount} of ${visibleIds.length} selected`
                : `Select all loaded (${items.length})`}
            </span>
          </label>
        </div>
      )}

      {bulkError && (
        <div className="error-banner" role="alert">
          {bulkError}
        </div>
      )}

      {onBulkPatchWatchlist && (
        <BulkWatchlistActionBar
          selectedCount={selectedCount}
          busy={bulkBusy}
          onApply={applyBulk}
          onClear={() => setSelectedIds(new Set())}
        />
      )}

      <div
        className="compact-watch-list"
        role="list"
        aria-label="Compact watchlist"
      >
        {items.map((item) => (
          <CompactWatchlistRow
            key={item.id}
            item={item}
            selected={selectedIds.has(item.id)}
            onToggleSelect={toggleSelect}
            onInspectMovie={onInspectMovie}
            onLogWatch={onLogWatch}
            onUpdated={onUpdated}
          />
        ))}
      </div>
    </div>
  );
}
