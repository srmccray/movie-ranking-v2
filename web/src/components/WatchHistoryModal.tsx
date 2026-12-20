import { useState } from "react";
import { api, type LibraryEntry } from "../api/client";

type Props = {
  entry: LibraryEntry;
  onClose: () => void;
  onChanged: () => Promise<void>;
};

export function WatchHistoryModal({ entry, onClose, onChanged }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editDate, setEditDate] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function saveEdit(watchId: string) {
    setError(null);
    try {
      await api.editWatch(watchId, {
        rating: editRating,
        watched_at: `${editDate}T12:00:00Z`,
      });
      setEditingId(null);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function deleteWatch(watchId: string) {
    setError(null);
    try {
      await api.deleteWatch(watchId);
      await onChanged();
      if (entry.watches.length <= 1) onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="history-heading">
      <div className="modal-panel">
        <div className="top-header">
          <h2 id="history-heading" className="card-title">
            Watch History: {entry.title}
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

        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
          {entry.watches.map((w) => {
            const isoDate = w.watched_at.slice(0, 10);
            return (
              <div key={w.id} className="card">
                {editingId === w.id ? (
                  <div className="header-actions">
                    <label className="muted" htmlFor={`rate-${w.id}`}>
                      Rating
                    </label>
                    <select
                      id={`rate-${w.id}`}
                      className="input"
                      value={editRating}
                      onChange={(e) => setEditRating(Number(e.target.value))}
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Watch date"
                      type="date"
                      className="input"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                    />
                    <button type="button" className="btn btn-primary" onClick={() => saveEdit(w.id)}>
                      Save
                    </button>
                    <button type="button" className="btn" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="top-header" style={{ borderBottom: "none", paddingBottom: 0 }}>
                    <div>
                      <span className="rating-pill">{w.rating} / 5</span> ·{" "}
                      <span>{isoDate}</span> <span className="badge">{w.source}</span>
                    </div>
                    <div className="header-actions">
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          setEditingId(w.id);
                          setEditRating(w.rating);
                          setEditDate(isoDate);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => deleteWatch(w.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
