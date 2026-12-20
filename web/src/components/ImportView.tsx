import { useState } from "react";
import { api, type PrimeCommitItem, type PrimePreviewResponse } from "../api/client";

type Props = {
  onImported: () => Promise<void>;
};

export function ImportView({ onImported }: Props) {
  const [preview, setPreview] = useState<PrimePreviewResponse | null>(null);
  const [decisions, setDecisions] = useState<Record<string, { rating: number; action: "add" | "skip" }>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatusMsg(null);
    try {
      const res = await api.previewPrimeCsv(file);
      setPreview(res);
      const next: Record<string, { rating: number; action: "add" | "skip" }> = {};
      for (const item of res.items) {
        next[item.fingerprint] = {
          rating: 4,
          action: item.already_imported || !item.proposed_tmdb_id ? "skip" : "add",
        };
      }
      setDecisions(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV preview failed");
    }
  }

  async function handleCommit() {
    if (!preview) return;
    setError(null);
    const items: PrimeCommitItem[] = [];
    for (const row of preview.items) {
      if (!row.proposed_tmdb_id) continue;
      const d = decisions[row.fingerprint] ?? { rating: 4, action: "skip" as const };
      items.push({
        tmdb_id: row.proposed_tmdb_id,
        rating: d.rating,
        watched_at: row.watched_at ?? undefined,
        fingerprint: row.fingerprint,
        action: d.action,
      });
    }
    try {
      const res = await api.commitPrimeImport(items);
      setStatusMsg(
        `Added ${res.added_count}, skipped ${res.skipped_count}, duplicates ${res.duplicate_count}.`,
      );
      await onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Commit failed");
    }
  }

  return (
    <section className="card" aria-label="Amazon Prime CSV import">
      <h2 className="card-title">Import Amazon Prime Watch History</h2>
      <div className="field-row">
        <label htmlFor="prime-csv-input">Upload Watch History CSV</label>
        <input id="prime-csv-input" type="file" accept=".csv" className="input" onChange={handleFileChange} />
      </div>
      {error && <div className="error-banner" role="alert">{error}</div>}
      {statusMsg && <div className="badge" role="status">{statusMsg}</div>}
      {preview && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
          <p className="muted">
            Found {preview.movies_found} movies ({preview.tv_shows_filtered} TV episodes filtered).
          </p>
          {preview.items.map((item) => {
            const d = decisions[item.fingerprint] ?? { rating: 4, action: "add" as const };
            return (
              <div key={item.fingerprint} className="card">
                <div className="top-header" style={{ borderBottom: "none", paddingBottom: 0 }}>
                  <div>
                    <strong>{item.csv_title}</strong> →{" "}
                    <span>{item.proposed_title ?? "No match"}</span>
                  </div>
                  <div className="header-actions">
                    <select
                      aria-label={`Action for ${item.csv_title}`}
                      className="input"
                      value={d.action}
                      onChange={(e) =>
                        setDecisions((prev) => ({
                          ...prev,
                          [item.fingerprint]: { ...d, action: e.target.value as "add" | "skip" },
                        }))
                      }
                    >
                      <option value="add">Add</option>
                      <option value="skip">Skip</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
          <button type="button" className="btn btn-primary" onClick={handleCommit}>
            Commit Import
          </button>
        </div>
      )}
    </section>
  );
}
