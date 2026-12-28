import { useEffect, useState } from "react";
import type { VocabularyItem, WatchFilters } from "../api/client";
import { STANDOUT_ASPECTS, WATCH_FORMATS } from "../constants";
import type { ReturnFocusTarget } from "../hooks/useDialogLifecycle";
import { useLibraryVocabulary } from "../hooks/useLibraryVocabulary";
import { TMDB_GENRE_OPTIONS } from "../utils/genreRadar";
import { DrawerShell } from "./DrawerShell";
import { MissingDetailsFilterSection } from "./MissingDetailsFilterSection";
import { WatchFormatIcon } from "./WatchFormatIcon";

const RATING_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "all", label: "All Ratings" },
  { value: "5", label: "5 ★ only" },
  { value: "4plus", label: "4+ ★" },
  { value: "4", label: "4 ★ only" },
  { value: "3", label: "3 ★ only" },
  { value: "2", label: "2 ★ only" },
  { value: "1", label: "1 ★ only" },
];

function VocabularyQuickFilterSection({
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
  filters: WatchFilters;
  returnFocusTo?: ReturnFocusTarget;
  onApply: (next: WatchFilters) => void;
  onClose: () => void;
};

export function LibraryFilterFlyout({
  open,
  filters,
  returnFocusTo = null,
  onApply,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<WatchFilters>(filters);
  const [tagDraft, setTagDraft] = useState(filters.tag ?? "");
  const [watchedWithDraft, setWatchedWithDraft] = useState(filters.watched_with ?? "");
  const [platformDraft, setPlatformDraft] = useState(filters.watch_platform ?? "");
  const vocab = useLibraryVocabulary(open);

  useEffect(() => {
    if (!open) return;
    setDraft(filters);
    setTagDraft(filters.tag ?? "");
    setWatchedWithDraft(filters.watched_with ?? "");
    setPlatformDraft(filters.watch_platform ?? "");
  }, [open, filters]);

  const ratingValue =
    draft.min_rating === 4
      ? "4plus"
      : draft.rating !== undefined
        ? String(draft.rating)
        : "all";

  function applyDraft() {
    onApply({
      ...draft,
      tag: tagDraft.trim() || undefined,
      watched_with: watchedWithDraft.trim() || undefined,
      watch_platform: platformDraft.trim() || undefined,
    });
    onClose();
  }

  function resetDraft() {
    onApply({ q: filters.q });
    onClose();
  }

  return (
    <DrawerShell
      open={open}
      title="Filter Watched Library"
      closeLabel="Close filters"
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
        <span className="muted">Rating</span>
        <div className="filter-pill-grid" role="group" aria-label="Filter by rating">
          {RATING_OPTIONS.map((opt) => {
            const active = ratingValue === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                onClick={() => {
                  if (opt.value === "all") {
                    setDraft({ ...draft, rating: undefined, min_rating: undefined });
                  } else if (opt.value === "4plus") {
                    setDraft({ ...draft, rating: undefined, min_rating: 4 });
                  } else {
                    setDraft({ ...draft, rating: Number(opt.value), min_rating: undefined });
                  }
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-modal-section">
        <span className="muted">Genre</span>
        <div className="filter-pill-grid" role="group" aria-label="Filter by genre">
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

      <div className="filter-modal-section">
        <span className="muted">Viewing Format</span>
        <div className="filter-pill-grid" role="group" aria-label="Filter by viewing format">
          <button
            type="button"
            className={`btn btn-chip ${draft.watch_format === undefined ? "btn-active" : ""}`}
            aria-pressed={draft.watch_format === undefined}
            onClick={() => setDraft({ ...draft, watch_format: undefined })}
          >
            All Formats
          </button>
          {WATCH_FORMATS.map((fmt) => {
            const active = draft.watch_format === fmt.value;
            return (
              <button
                key={fmt.value}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                onClick={() =>
                  setDraft({
                    ...draft,
                    watch_format: active ? undefined : fmt.value,
                  })
                }
              >
                <WatchFormatIcon format={fmt.value} />
                <span>{fmt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-modal-section">
        <span className="muted">Watch History</span>
        <div className="filter-pill-grid">
          <button
            type="button"
            className={`btn btn-chip ${draft.rewatches_only ? "btn-active" : ""}`}
            aria-pressed={Boolean(draft.rewatches_only)}
            onClick={() =>
              setDraft({ ...draft, rewatches_only: draft.rewatches_only ? undefined : true })
            }
          >
            Rewatches only
          </button>
          <button
            type="button"
            className={`btn btn-chip ${draft.exclude_would_not_rewatch ? "btn-active" : ""}`}
            aria-pressed={Boolean(draft.exclude_would_not_rewatch)}
            onClick={() =>
              setDraft({
                ...draft,
                exclude_would_not_rewatch: draft.exclude_would_not_rewatch ? undefined : true,
              })
            }
          >
            Hide One &amp; Done
          </button>
          <button
            type="button"
            className={`btn btn-chip ${draft.has_exact_date === false ? "btn-active" : ""}`}
            aria-pressed={draft.has_exact_date === false}
            onClick={() =>
              setDraft({
                ...draft,
                has_exact_date: draft.has_exact_date === false ? undefined : false,
              })
            }
          >
            Seen previously only
          </button>
          <button
            type="button"
            className={`btn btn-chip ${draft.has_exact_date === true ? "btn-active" : ""}`}
            aria-pressed={draft.has_exact_date === true}
            onClick={() =>
              setDraft({
                ...draft,
                has_exact_date: draft.has_exact_date === true ? undefined : true,
              })
            }
          >
            Dated watches only
          </button>
        </div>
      </div>

      <MissingDetailsFilterSection
        value={draft.missing}
        onChange={(missing) => setDraft({ ...draft, missing })}
      />

      <div className="filter-modal-section">
        <span className="muted">What Stood Out</span>
        <div className="filter-pill-grid" role="group" aria-label="Filter by standout aspect">
          <button
            type="button"
            className={`btn btn-chip ${draft.standout_aspect === undefined ? "btn-active" : ""}`}
            aria-pressed={draft.standout_aspect === undefined}
            onClick={() => setDraft({ ...draft, standout_aspect: undefined })}
          >
            All Aspects
          </button>
          {STANDOUT_ASPECTS.map((aspect) => {
            const active = draft.standout_aspect === aspect.value;
            return (
              <button
                key={aspect.value}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                onClick={() =>
                  setDraft({
                    ...draft,
                    standout_aspect: active ? undefined : aspect.value,
                  })
                }
              >
                {aspect.label}
              </button>
            );
          })}
        </div>
      </div>

      <VocabularyQuickFilterSection
        label="Platform / Screening"
        inputAriaLabel="Filter by platform"
        placeholder="e.g. IMAX, Netflix, Criterion"
        groupAriaLabel="Quick filter by platform"
        prefix=""
        value={platformDraft}
        items={vocab.watch_platforms ?? []}
        onChange={setPlatformDraft}
      />

      <VocabularyQuickFilterSection
        label="Tag"
        inputAriaLabel="Filter by tag"
        placeholder="e.g. comfort-movie"
        groupAriaLabel="Quick filter by tag"
        prefix="#"
        value={tagDraft}
        items={vocab.tags}
        onChange={setTagDraft}
      />

      <VocabularyQuickFilterSection
        label="Watched with"
        inputAriaLabel="Filter by companion"
        placeholder="e.g. Alice"
        groupAriaLabel="Quick filter by companion"
        prefix="👤 "
        value={watchedWithDraft}
        items={vocab.watched_with}
        onChange={setWatchedWithDraft}
      />
    </DrawerShell>
  );
}
