import { useState } from "react";
import type { BulkEditWatchlistPayload, WatchlistItem } from "../../api/client";
import { useRangeSelection } from "../../hooks/useRangeSelection";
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
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const visibleIds = items.map((item) => item.id);
  const {
    selectedIds,
    targetIds: ids,
    selectedCount,
    allSelected,
    toggleSelect,
    toggleAll,
    clearSelection,
  } = useRangeSelection(visibleIds);

  async function applyBulk(payload: BulkWatchlistOperation) {
    if (!onBulkPatchWatchlist || ids.length === 0) return;
    setBulkBusy(true);
    setBulkError(null);
    try {
      await onBulkPatchWatchlist({ delete: false, ...payload, watchlist_ids: ids });
      clearSelection();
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
          onClear={clearSelection}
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
