import { useEffect, useState } from "react";
import type { WatchFilters } from "../api/client";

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
  onApply: (next: WatchFilters) => void;
  onClose: () => void;
};

export function LibraryFilterModal({ open, filters, onApply, onClose }: Props) {
  const [draft, setDraft] = useState<WatchFilters>(filters);
  const [tagDraft, setTagDraft] = useState(filters.tag ?? "");
  const [watchedWithDraft, setWatchedWithDraft] = useState(filters.watched_with ?? "");

  useEffect(() => {
    if (!open) return;
    setDraft(filters);
    setTagDraft(filters.tag ?? "");
    setWatchedWithDraft(filters.watched_with ?? "");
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
      className="log-watch-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="log-watch-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Advanced library filters"
      >
        <div className="log-watch-header">
          <h2 className="log-watch-title">Filter Watched Library</h2>
          <button
            type="button"
            className="btn log-watch-close"
            aria-label="Close filters"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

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

        <label className="field-row">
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

        <label className="field-row">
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

        <div className="log-watch-footer">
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
