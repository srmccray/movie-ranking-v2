import { useEffect, useRef, useState } from "react";
import type { WatchFilters } from "../api/client";
import { standoutAspectLabel } from "../constants";
import { TMDB_GENRE_OPTIONS } from "../utils/genreRadar";
import { LibraryFilterFlyout } from "./LibraryFilterFlyout";
import { MISSING_DETAIL_LABELS } from "./MissingDetailsFilterSection";

type Props = {
  filters: WatchFilters;
  hasActiveFilters: boolean;
  onFiltersChange: (next: WatchFilters) => void;
  onClearFilters: () => void;
};

type ActivePill = {
  key: string;
  label: string;
  removeLabel: string;
  onRemove: () => void;
};

export function LibraryFilterBar({
  filters,
  hasActiveFilters,
  onFiltersChange,
  onClearFilters,
}: Props) {
  const [queryText, setQueryText] = useState(filters.q ?? "");
  const [modalOpen, setModalOpen] = useState(false);
  const filterBtnRef = useRef<HTMLButtonElement | null>(null);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const onFiltersChangeRef = useRef(onFiltersChange);
  onFiltersChangeRef.current = onFiltersChange;

  useEffect(() => {
    setQueryText(filters.q ?? "");
  }, [filters.q]);

  useEffect(() => {
    const trimmed = queryText.trim();
    const current = (filtersRef.current.q ?? "").trim();
    if (trimmed === current) return;
    const timer = window.setTimeout(() => {
      onFiltersChangeRef.current({ ...filtersRef.current, q: trimmed || undefined });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [queryText]);

  const advancedCount = [
    filters.rating !== undefined || filters.min_rating !== undefined,
    filters.genre_id !== undefined,
    Boolean(filters.rewatches_only),
    Boolean(filters.exclude_would_not_rewatch),
    Boolean(filters.tag),
    Boolean(filters.watched_with),
    Boolean(filters.watch_format),
    Boolean(filters.watch_platform),
    Boolean(filters.standout_aspect),
    filters.has_exact_date !== undefined,
    Boolean(filters.missing),
  ].filter(Boolean).length;

  const activePills: ActivePill[] = [];
  if (filters.q) {
    activePills.push({
      key: "q",
      label: `Search: "${filters.q}"`,
      removeLabel: "Remove search filter",
      onRemove: () => {
        setQueryText("");
        onFiltersChange({ ...filters, q: undefined });
      },
    });
  }
  if (filters.favorites_only) {
    activePills.push({
      key: "fav",
      label: "♥ Favorites",
      removeLabel: "Remove Favorites filter",
      onRemove: () => onFiltersChange({ ...filters, favorites_only: undefined }),
    });
  }
  if (filters.min_rating === 4) {
    activePills.push({
      key: "min4",
      label: "4+ ★",
      removeLabel: "Remove 4+ rating filter",
      onRemove: () => onFiltersChange({ ...filters, min_rating: undefined }),
    });
  } else if (filters.rating !== undefined) {
    activePills.push({
      key: "rating",
      label: `${filters.rating} ★ only`,
      removeLabel: "Remove rating filter",
      onRemove: () => onFiltersChange({ ...filters, rating: undefined }),
    });
  }
  if (filters.genre_id !== undefined) {
    const genreName =
      TMDB_GENRE_OPTIONS.find((g) => g.id === filters.genre_id)?.name ?? `Genre ${filters.genre_id}`;
    activePills.push({
      key: "genre",
      label: `Genre: ${genreName}`,
      removeLabel: `Remove ${genreName} filter`,
      onRemove: () => onFiltersChange({ ...filters, genre_id: undefined }),
    });
  }
  if (filters.rewatches_only) {
    activePills.push({
      key: "rewatches",
      label: "Rewatches only",
      removeLabel: "Remove Rewatches only filter",
      onRemove: () => onFiltersChange({ ...filters, rewatches_only: undefined }),
    });
  }
  if (filters.exclude_would_not_rewatch) {
    activePills.push({
      key: "one-done",
      label: "Hide One & Done",
      removeLabel: "Remove Hide One & Done filter",
      onRemove: () => onFiltersChange({ ...filters, exclude_would_not_rewatch: undefined }),
    });
  }
  if (filters.tag) {
    activePills.push({
      key: "tag",
      label: `#${filters.tag}`,
      removeLabel: `Remove #${filters.tag} tag filter`,
      onRemove: () => onFiltersChange({ ...filters, tag: undefined }),
    });
  }
  if (filters.watched_with) {
    activePills.push({
      key: "watched_with",
      label: `With: ${filters.watched_with}`,
      removeLabel: `Remove ${filters.watched_with} companion filter`,
      onRemove: () => onFiltersChange({ ...filters, watched_with: undefined }),
    });
  }
  if (filters.watch_format) {
    const label =
      filters.watch_format.charAt(0).toUpperCase() + filters.watch_format.slice(1);
    activePills.push({
      key: "watch_format",
      label: `Format: ${label}`,
      removeLabel: `Remove ${label} format filter`,
      onRemove: () => onFiltersChange({ ...filters, watch_format: undefined }),
    });
  }
  if (filters.watch_platform) {
    activePills.push({
      key: "watch_platform",
      label: `Platform: ${filters.watch_platform}`,
      removeLabel: `Remove ${filters.watch_platform} platform filter`,
      onRemove: () => onFiltersChange({ ...filters, watch_platform: undefined }),
    });
  }
  if (filters.standout_aspect) {
    const aspectLabel = standoutAspectLabel(filters.standout_aspect);
    activePills.push({
      key: "standout_aspect",
      label: `Standout: ${aspectLabel}`,
      removeLabel: `Remove ${aspectLabel} standout filter`,
      onRemove: () => onFiltersChange({ ...filters, standout_aspect: undefined }),
    });
  }
  if (filters.has_exact_date !== undefined) {
    activePills.push({
      key: "has_exact_date",
      label: filters.has_exact_date ? "Dated watches only" : "Seen previously only",
      removeLabel: "Remove date precision filter",
      onRemove: () => onFiltersChange({ ...filters, has_exact_date: undefined }),
    });
  }
  if (filters.missing) {
    const missingLabel = MISSING_DETAIL_LABELS[filters.missing];
    activePills.push({
      key: "missing",
      label: missingLabel,
      removeLabel: `Remove ${missingLabel} filter`,
      onRemove: () => onFiltersChange({ ...filters, missing: undefined }),
    });
  }

  return (
    <>
      <div className="filter-bar card" role="search" aria-label="Filter watched library">
        <div className="filter-bar-row">
          <div className="filter-search-wrap">
            <input
              type="search"
              className="input filter-search-input"
              aria-label="Search watched library"
              placeholder="Search watched titles, directors, or cast..."
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </div>

          <button
            type="button"
            className={`btn ${filters.favorites_only ? "btn-active" : ""}`}
            aria-pressed={Boolean(filters.favorites_only)}
            onClick={() =>
              onFiltersChange({
                ...filters,
                q: queryText.trim() || undefined,
                favorites_only: filters.favorites_only ? undefined : true,
              })
            }
          >
            ♥ Favorites
          </button>

          <button
            type="button"
            className={`btn ${filters.min_rating === 4 ? "btn-active" : ""}`}
            aria-pressed={filters.min_rating === 4}
            onClick={() =>
              onFiltersChange({
                ...filters,
                q: queryText.trim() || undefined,
                rating: undefined,
                min_rating: filters.min_rating === 4 ? undefined : 4,
              })
            }
          >
            4+ ★
          </button>

          <button
            ref={filterBtnRef}
            type="button"
            className={`btn ${advancedCount > 0 ? "btn-active" : ""}`}
            aria-haspopup="dialog"
            aria-expanded={modalOpen}
            onClick={() => setModalOpen(true)}
          >
            {advancedCount > 0 ? `Filters · ${advancedCount}` : "Filters"}
          </button>
        </div>

        {hasActiveFilters && activePills.length > 0 && (
          <div className="filter-pills-bar" role="region" aria-label="Active filters">
            {activePills.map((pill) => (
              <span key={pill.key} className="badge active-filter-pill">
                <span>{pill.label}</span>
                <button
                  type="button"
                  className="filter-pill-remove"
                  aria-label={pill.removeLabel}
                  onClick={pill.onRemove}
                >
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setQueryText("");
                onClearFilters();
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      <LibraryFilterFlyout
        open={modalOpen}
        filters={filters}
        returnFocusTo={filterBtnRef}
        onApply={onFiltersChange}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
