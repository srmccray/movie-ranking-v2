import { useCallback, useState } from "react";

export function useRangeSelection(visibleIds: string[]) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [lastClickedId, setLastClickedId] = useState<string | null>(null);

  const selectedCount = visibleIds.filter((id) => selectedIds.has(id)).length;
  const allSelected = visibleIds.length > 0 && selectedCount === visibleIds.length;
  const targetIds = visibleIds.filter((id) => selectedIds.has(id));

  const toggleSelect = useCallback(
    (id: string, shiftKey: boolean) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (shiftKey && lastClickedId) {
          const a = visibleIds.indexOf(lastClickedId);
          const b = visibleIds.indexOf(id);
          if (a >= 0 && b >= 0) {
            const [lo, hi] = a <= b ? [a, b] : [b, a];
            const shouldSelect = !prev.has(id);
            for (let i = lo; i <= hi; i += 1) {
              if (shouldSelect) next.add(visibleIds[i]);
              else next.delete(visibleIds[i]);
            }
            return next;
          }
        }
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
      setLastClickedId(id);
    },
    [lastClickedId, visibleIds],
  );

  const toggleAll = useCallback(() => {
    setSelectedIds((prev) => {
      const count = visibleIds.filter((id) => prev.has(id)).length;
      if (visibleIds.length > 0 && count === visibleIds.length) {
        return new Set();
      }
      return new Set(visibleIds);
    });
  }, [visibleIds]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  return {
    selectedIds,
    targetIds,
    selectedCount,
    allSelected,
    toggleSelect,
    toggleAll,
    clearSelection,
  };
}
