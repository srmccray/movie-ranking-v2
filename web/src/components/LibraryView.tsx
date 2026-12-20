import { useState } from "react";
import { api, type LibraryEntry, type LibraryPage } from "../api/client";
import { WatchHistoryModal } from "./WatchHistoryModal";

type Props = {
  pageData: LibraryPage | null;
  loading: boolean;
  onRefresh: (page?: number) => Promise<void>;
  onRewatch: (entry: LibraryEntry) => void;
};

export function LibraryView({ pageData, loading, onRefresh, onRewatch }: Props) {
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
        <p className="muted">Tap + Log Watch to record your first movie and rating.</p>
      </section>
    );
  }

  const totalPages = Math.max(1, Math.ceil(pageData.total / pageData.page_size));

  return (
    <section aria-label="Watched movies">
      <div className="card-grid">
        {pageData.items.map((entry) => (
          <article key={entry.id} className="card">
            <h2 className="card-title">
              {entry.title} {entry.year ? `(${entry.year})` : ""}
            </h2>
            <div className="header-actions">
              <span className="rating-pill">{entry.current_rating} / 5</span>
              <span className="badge">
                {entry.watch_count} {entry.watch_count === 1 ? "watch" : "watches"}
              </span>
              <span className="muted">Last: {entry.last_watched_at.slice(0, 10)}</span>
            </div>
            <div className="muted">{entry.genre_names.join(" · ") || "Uncategorized"}</div>
            <div className="header-actions" style={{ marginTop: "auto", paddingTop: 8 }}>
              <button type="button" className="btn btn-primary" onClick={() => onRewatch(entry)}>
                Log Rewatch
              </button>
              <button type="button" className="btn" onClick={() => setHistoryEntry(entry)}>
                History
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={async () => {
                  await api.deleteEntry(entry.id);
                  await onRefresh(pageData.page);
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="header-actions" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn"
            disabled={pageData.page <= 1}
            onClick={() => void onRefresh(pageData.page - 1)}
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
            onClick={() => void onRefresh(pageData.page + 1)}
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
            await onRefresh(pageData.page);
            setHistoryEntry(null);
          }}
        />
      )}
    </section>
  );
}
