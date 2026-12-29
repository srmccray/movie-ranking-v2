import { useEffect, useState } from "react";
import type { VocabularyItem, WatchlistFilters, WatchlistStatus } from "../../api/client";
import type { ReturnFocusTarget } from "../../hooks/useDialogLifecycle";
import { useLibraryVocabulary } from "../../hooks/useLibraryVocabulary";
import { TMDB_GENRE_OPTIONS } from "../../utils/genreRadar";
import { DrawerShell } from "../common/DrawerShell";

const STATUS_OPTIONS: ReadonlyArray<{ value: WatchlistStatus; label: string }> = [
  { value: "unwatched", label: "Unwatched" },
  { value: "watched", label: "Watched" },
  { value: "all", label: "All" },
];

function WatchlistVocabFilterSection({
  label,
  inputAriaLabel,
  placeholder,
  groupAriaLabel,
  prefix,
  value,
  items,
  onChange,
}: {
  label: string;
  inputAriaLabel: string;
  placeholder: string;
  groupAriaLabel: string;
  prefix: string;
  value: string;
  items: ReadonlyArray<VocabularyItem>;
  onChange: (next: string) => void;
}) {
  return (
    <div className="filter-modal-section">
      <label className="field-row" style={{ marginBottom: 0 }}>
        <span className="muted">{label}</span>
        <input
          type="text"
          className="input"
          aria-label={inputAriaLabel}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      {items.length > 0 && (
        <div className="filter-pill-grid" role="group" aria-label={groupAriaLabel}>
          {items.slice(0, 12).map((item) => {
            const active = value.trim().toLowerCase() === item.value.toLowerCase();
            return (
              <button
                key={item.value}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                onClick={() => onChange(active ? "" : item.value)}
              >
                {prefix}
                {item.value} ({item.count})
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

type Props = {
  open: boolean;
  filters: WatchlistFilters;
  returnFocusTo?: ReturnFocusTarget;
  onApply: (next: WatchlistFilters) => void;
  onClose: () => void;
};

export function WatchlistFilterFlyout({
  open,
  filters,
  returnFocusTo = null,
  onApply,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<WatchlistFilters>(filters);
  const [recByDraft, setRecByDraft] = useState(filters.recommended_by ?? "");
  const [tagDraft, setTagDraft] = useState(filters.tag ?? "");
  const vocab = useLibraryVocabulary(open);

  useEffect(() => {
    if (!open) return;
    setDraft(filters);
    setRecByDraft(filters.recommended_by ?? "");
    setTagDraft(filters.tag ?? "");
  }, [open, filters]);

  const activeStatus = draft.status ?? "unwatched";
  const recItems = vocab.recommended_by?.length ? vocab.recommended_by : vocab.watched_with;
  const tagItems = vocab.watchlist_tags?.length ? vocab.watchlist_tags : vocab.tags;

  function applyDraft() {
    onApply({
      ...draft,
      status: activeStatus,
      recommended_by: recByDraft.trim() || undefined,
      tag: tagDraft.trim() || undefined,
    });
    onClose();
  }

  function resetDraft() {
    onApply({ status: "unwatched", q: filters.q });
    onClose();
  }

  return (
    <DrawerShell
      open={open}
      title="Filter Watchlist"
      closeLabel="Close watchlist filters"
      closeButtonContent="✕"
      closeButtonClassName="btn log-watch-close"
      backdropClassName="drawer-backdrop-form"
      panelClassName="filter-flyout-panel"
      bodyClassName="filter-flyout-body"
      returnFocusTo={returnFocusTo}
      onClose={onClose}
      footer={
        <div className="filter-flyout-footer">
          <button type="button" className="btn" onClick={resetDraft}>
            Reset
          </button>
          <button type="button" className="btn btn-primary" onClick={applyDraft}>
            Show Results
          </button>
        </div>
      }
    >
      <div className="filter-modal-section">
        <span className="muted">Status</span>
        <div className="filter-pill-grid" role="group" aria-label="Filter by watched status">
          {STATUS_OPTIONS.map((opt) => {
            const active = activeStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                onClick={() => setDraft({ ...draft, status: opt.value })}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-modal-section">
        <span className="muted">Genre</span>
        <div className="filter-pill-grid" role="group" aria-label="Filter watchlist by genre">
          <button
            type="button"
            className={`btn btn-chip ${draft.genre_id === undefined ? "btn-active" : ""}`}
            aria-pressed={draft.genre_id === undefined}
            onClick={() => setDraft({ ...draft, genre_id: undefined })}
          >
            All Genres
          </button>
          {TMDB_GENRE_OPTIONS.map((g) => {
            const active = draft.genre_id === g.id;
            return (
              <button
                key={g.id}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                onClick={() => setDraft({ ...draft, genre_id: active ? undefined : g.id })}
              >
                {g.name}
              </button>
            );
          })}
        </div>
      </div>

      <WatchlistVocabFilterSection
        label="Recommended by"
        inputAriaLabel="Filter by recommender"
        placeholder="e.g. Alice"
        groupAriaLabel="Quick filter by recommender"
        prefix="👤 "
        value={recByDraft}
        items={recItems}
        onChange={setRecByDraft}
      />

      <WatchlistVocabFilterSection
        label="Tag"
        inputAriaLabel="Filter watchlist by tag"
        placeholder="e.g. date-night"
        groupAriaLabel="Quick filter watchlist by tag"
        prefix="#"
        value={tagDraft}
        items={tagItems}
        onChange={setTagDraft}
      />
    </DrawerShell>
  );
}
