import { useEffect, useId, useRef, useState } from "react";
import { api, type LibraryVocabulary, type WatchFilters } from "../api/client";
import { WATCH_FORMATS } from "./WatchEnrichmentFields";
import { WatchFormatIcon } from "./WatchFormatIcon";

export const GENRE_OPTIONS: ReadonlyArray<{ id: number; name: string }> = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 18, name: "Drama" },
  { id: 14, name: "Fantasy" },
  { id: 27, name: "Horror" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 53, name: "Thriller" },
];

const RATING_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "all", label: "All Ratings" },
  { value: "5", label: "5 ★ only" },
  { value: "4plus", label: "4+ ★" },
  { value: "4", label: "4 ★ only" },
  { value: "3", label: "3 ★ only" },
  { value: "2", label: "2 ★ only" },
  { value: "1", label: "1 ★ only" },
];

type Props = {
  open: boolean;
  filters: WatchFilters;
  returnFocusTo?: HTMLElement | null;
  onApply: (next: WatchFilters) => void;
  onClose: () => void;
};

export function LibraryFilterModal({
  open,
  filters,
  returnFocusTo = null,
  onApply,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<WatchFilters>(filters);
  const [tagDraft, setTagDraft] = useState(filters.tag ?? "");
  const [watchedWithDraft, setWatchedWithDraft] = useState(filters.watched_with ?? "");
  const [vocab, setVocab] = useState<LibraryVocabulary>({ tags: [], watched_with: [] });
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      closeBtnRef.current?.focus();
    } else if (!open && wasOpenRef.current) {
      returnFocusTo?.focus();
    }
    wasOpenRef.current = open;
  }, [open, returnFocusTo]);

  useEffect(() => {
    if (!open) return;
    setDraft(filters);
    setTagDraft(filters.tag ?? "");
    setWatchedWithDraft(filters.watched_with ?? "");
    let active = true;
    api
      .getVocabulary()
      .then((data) => {
        if (active) setVocab(data);
      })
      .catch(() => {
        // Non-blocking fallback to freeform input
      });
    return () => {
      active = false;
    };
  }, [open, filters]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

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
    });
    onClose();
  }

  function resetDraft() {
    onApply({ q: filters.q });
    onClose();
  }

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="drawer-panel filter-flyout-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Advanced library filters"
      >
        <div className="drawer-header">
          <h2 id={titleId} className="drawer-title">
            Filter Watched Library
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn log-watch-close"
            aria-label="Close filters"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="filter-flyout-body">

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
            {GENRE_OPTIONS.map((g) => {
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
                      watch_format: active
                        ? undefined
                        : (fmt.value as WatchFilters["watch_format"]),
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
          </div>
        </div>

        <div className="filter-modal-section">
          <label className="field-row" style={{ marginBottom: 0 }}>
            <span className="muted">Tag</span>
            <input
              type="text"
              className="input"
              aria-label="Filter by tag"
              placeholder="e.g. comfort-movie"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
            />
          </label>
          {vocab.tags.length > 0 && (
            <div className="filter-pill-grid" role="group" aria-label="Quick filter by tag">
              {vocab.tags.slice(0, 12).map((t) => {
                const active = tagDraft.trim().toLowerCase() === t.value.toLowerCase();
                return (
                  <button
                    key={t.value}
                    type="button"
                    className={`btn btn-chip ${active ? "btn-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => setTagDraft(active ? "" : t.value)}
                  >
                    #{t.value} ({t.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="filter-modal-section">
          <label className="field-row" style={{ marginBottom: 0 }}>
            <span className="muted">Watched with</span>
            <input
              type="text"
              className="input"
              aria-label="Filter by companion"
              placeholder="e.g. Alice"
              value={watchedWithDraft}
              onChange={(e) => setWatchedWithDraft(e.target.value)}
            />
          </label>
          {vocab.watched_with.length > 0 && (
            <div className="filter-pill-grid" role="group" aria-label="Quick filter by companion">
              {vocab.watched_with.slice(0, 12).map((c) => {
                const active = watchedWithDraft.trim().toLowerCase() === c.value.toLowerCase();
                return (
                  <button
                    key={c.value}
                    type="button"
                    className={`btn btn-chip ${active ? "btn-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => setWatchedWithDraft(active ? "" : c.value)}
                  >
                    👤 {c.value} ({c.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        </div>

        <div className="filter-flyout-footer">
          <button type="button" className="btn" onClick={resetDraft}>
            Reset
          </button>
          <button type="button" className="btn btn-primary" onClick={applyDraft}>
            Show Results
          </button>
        </div>
      </div>
    </div>
  );
}
