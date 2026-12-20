import { useState } from "react";
import { api, type LibraryEntry, type LibraryPage } from "../api/client";
import { MovieCard } from "./MovieCard";
import { WatchHistoryModal } from "./WatchHistoryModal";

export type LibrarySort = "recent" | "rating" | "title";

type Props = {
  pageData: LibraryPage | null;
  loading: boolean;
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
  onRefresh: (page?: number, sort?: LibrarySort) => Promise<void>;
  onRewatch: (entry: LibraryEntry) => void;
};

export function LibraryView({
  pageData,
  loading,
  sort,
  onSortChange,
  onRefresh,
  onRewatch,
}: Props) {
  const [historyEntry, setHistoryEntry] = useState<LibraryEntry | null>(null);

  if (loading && !pageData) {
    return (
      <div className="card-grid" aria-busy="true" aria-label="Loading library">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    );
  }

  if (!pageData || pageData.items.length === 0) {
    return (
      <section className="card" aria-label="Empty library">
        <h2 className="card-title">Your watch library is empty</h2>
        <p className="muted">
          Use the search bar above to find a movie and log your first rating.
        </p>
      </section>
    );
  }

  const totalPages = Math.max(1, Math.ceil(pageData.total / pageData.page_size));

  return (
    <section aria-label="Watched movies">
      <div className="section-header">
        <h2 className="section-title">
          Recently Watched <span className="muted">({pageData.total})</span>
        </h2>
        <label className="sort-control">
          <span className="muted">Sort by</span>
          <select
            className="input"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as LibrarySort)}
          >
            <option value="recent">Recent Watches</option>
            <option value="rating">Highest Rated</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </label>
      </div>

      <div className="movie-list-grid">
        {pageData.items.map((entry) => (
          <MovieCard
            key={entry.id}
            entry={entry}
            onRewatch={onRewatch}
            onHistory={setHistoryEntry}
            onDelete={async (entryId) => {
              await api.deleteEntry(entryId);
              await onRefresh(pageData.page, sort);
            }}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="header-actions" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn"
            disabled={pageData.page <= 1}
            onClick={() => void onRefresh(pageData.page - 1, sort)}
          >
            Previous
          </button>
          <span className="muted">
            Page {pageData.page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn"
            disabled={pageData.page >= totalPages}
            onClick={() => void onRefresh(pageData.page + 1, sort)}
          >
            Next
          </button>
        </div>
      )}

      {historyEntry && (
        <WatchHistoryModal
          entry={historyEntry}
          onClose={() => setHistoryEntry(null)}
          onChanged={async () => {
            await onRefresh(pageData.page, sort);
            setHistoryEntry(null);
          }}
        />
      )}
    </section>
  );
}
