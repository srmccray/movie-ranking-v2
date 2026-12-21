import { useState } from "react";
import { api, type WatchTile } from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";
import {
  WatchEnrichmentFields,
  parseTagsInput,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";

type Props = {
  tile: WatchTile;
  saving: boolean;
  onUpdated: () => Promise<void>;
  onError: (msg: string) => void;
};

export function MovieCardDetails({ tile, saving, onUpdated, onError }: Props) {
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draft, setDraft] = useState<WatchEnrichmentDraft>(() => ({
    notes: tile.notes ?? "",
    wouldNotRewatch: Boolean(tile.would_not_rewatch),
    watchFormat: tile.watch_format ?? "",
    isFavorite: Boolean(tile.is_favorite),
    tagsText: (tile.tags ?? []).join(", "),
  }));

  async function handleSave() {
    setSubmitting(true);
    try {
      await api.editWatch(tile.watch_id, {
        notes: draft.notes.trim() || null,
        would_not_rewatch: draft.wouldNotRewatch,
        watch_format: draft.watchFormat || null,
        is_favorite: draft.isFavorite,
        tags: parseTagsInput(draft.tagsText),
      });
      setEditing(false);
      await onUpdated();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to save watch details");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card-enrichment-block">
      <div className="header-actions">
        {tile.watch_format && <span className="badge">{tile.watch_format}</span>}
        {tile.would_not_rewatch && <span className="badge one-done-pill">One &amp; Done</span>}
        {(tile.tags ?? []).map((t) => (
          <span key={t} className="badge tag-pill">
            #{t}
          </span>
        ))}
        <button
          type="button"
          className="btn-link"
          disabled={saving || submitting}
          onClick={() => {
            setDraft({
              notes: tile.notes ?? "",
              wouldNotRewatch: Boolean(tile.would_not_rewatch),
              watchFormat: tile.watch_format ?? "",
              isFavorite: Boolean(tile.is_favorite),
              tagsText: (tile.tags ?? []).join(", "),
            });
            setEditing((prev) => !prev);
          }}
        >
          {editing ? "Close details" : tile.notes || tile.tags?.length ? "Edit details" : "+ Details"}
        </button>
      </div>

      {tile.notes && !editing && <p className="watch-note-preview">{tile.notes}</p>}

      {editing && (
        <div className="card-enrichment-editor">
          <WatchEnrichmentFields
            draft={draft}
            disabled={saving || submitting}
            onChange={setDraft}
          />
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={saving || submitting}
              onClick={() => void handleSave()}
            >
              {submitting ? <LoadingSpinner size="sm" label="Saving..." inline /> : "Save Details"}
            </button>
            <button
              type="button"
              className="btn"
              disabled={saving || submitting}
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
