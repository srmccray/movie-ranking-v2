import { useState } from "react";
import { api, type MovieSearchResult } from "../api/client";

type Props = {
  initialMovie?: { tmdb_id: number; title: string; year: number | null } | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
};

export function QuickAddModal({ initialMovie = null, onClose, onSaved }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieSearchResult[]>([]);
  const [selected, setSelected] = useState<{ tmdb_id: number; title: string; year: number | null } | null>(
    initialMovie,
  );
  const [rating, setRating] = useState(4);
  const [watchDate, setWatchDate] = useState(today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.searchMovies(query.trim());
      setResults(res.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await api.logWatch({
        tmdb_id: selected.tmdb_id,
        rating,
        watched_at: `${watchDate}T12:00:00Z`,
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="quick-add-heading">
      <div className="modal-panel">
        <div className="top-header">
          <h2 id="quick-add-heading" className="card-title">
            {selected ? `Log Watch: ${selected.title}` : "Quick-Add Movie"}
          </h2>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            {error}
          </div>
        )}

        {!selected ? (
          <>
            <form onSubmit={handleSearch} className="field-row" style={{ marginTop: 12 }}>
              <label htmlFor="movie-search-input">Movie Title</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="movie-search-input"
                  className="input"
                  style={{ flex: 1 }}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search TMDB (e.g. Dune)..."
                />
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  Search
                </button>
              </div>
            </form>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {results.map((m) => (
                <button
                  key={m.tmdb_id}
                  type="button"
                  className="btn"
                  style={{ justifyContent: "space-between" }}
                  onClick={() => setSelected({ tmdb_id: m.tmdb_id, title: m.title, year: m.year ?? null })}
                >
                  <span>
                    {m.title} {m.year ? `(${m.year})` : ""}
                  </span>
                  <span className="muted">
                    {m.watch_count > 0 ? `Watched ${m.watch_count}x` : "Select"}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <form onSubmit={handleSave} style={{ marginTop: 12 }}>
            <div className="field-row">
              <label htmlFor="watch-rating-select">Rating (1–5)</label>
              <select
                id="watch-rating-select"
                className="input"
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </div>
            <div className="field-row">
              <label htmlFor="watch-date-input">Watch Date</label>
              <input
                id="watch-date-input"
                type="date"
                className="input"
                value={watchDate}
                onChange={(e) => setWatchDate(e.target.value)}
                required
              />
            </div>
            <div className="header-actions">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving..." : "Save Watch"}
              </button>
              {!initialMovie && (
                <button type="button" className="btn" onClick={() => setSelected(null)}>
                  Change Movie
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
