import { useState } from "react";
import { api, type EditWatchPayload, type WatchTile } from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";
import { WatchFormatBadge } from "./WatchFormatIcon";
import {
  WatchEnrichmentFields,
  parseTagsInput,
  parseWatchedWithInput,
  sortPillsAlphabetically,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";

type Props = {
  tile: WatchTile;
  saving: boolean;
  onUpdated: () => Promise<void>;
  onPatchWatch?: (
    watchId: string,
    entryId: string,
    payload: EditWatchPayload,
  ) => Promise<void>;
  onError: (msg: string) => void;
};

export function MovieCardDetails({ tile, saving, onUpdated, onPatchWatch, onError }: Props) {
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draft, setDraft] = useState<WatchEnrichmentDraft>(() => ({
    notes: tile.notes ?? "",
    wouldNotRewatch: Boolean(tile.would_not_rewatch),
    watchFormat: tile.watch_format ?? "",
    isFavorite: Boolean(tile.is_favorite),
    tagsText: (tile.tags ?? []).join(", "),
    watchedWithText: (tile.watched_with ?? []).join(", "),
  }));

  async function handleSave() {
    setSubmitting(true);
    try {
      const payload: EditWatchPayload = {
        notes: draft.notes.trim() || null,
        would_not_rewatch: draft.wouldNotRewatch,
        watch_format: draft.watchFormat || null,
        is_favorite: draft.isFavorite,
        tags: parseTagsInput(draft.tagsText),
        watched_with: parseWatchedWithInput(draft.watchedWithText),
      };
      if (onPatchWatch) {
        await onPatchWatch(tile.watch_id, tile.entry_id, payload);
      } else {
        await api.editWatch(tile.watch_id, payload);
        await onUpdated();
      }
      setEditing(false);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to save watch details");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card-enrichment-block">
      <div className="header-actions">
        <WatchFormatBadge format={tile.watch_format} />
        {tile.would_not_rewatch && <span className="badge one-done-pill">One &amp; Done</span>}
        {sortPillsAlphabetically(tile.tags).map((t) => (
          <span key={t} className="badge tag-pill">
            #{t}
          </span>
        ))}
        {sortPillsAlphabetically(tile.watched_with).map((person) => (
          <span key={person} className="badge companion-pill">
            👤 {person}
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
              watchedWithText: (tile.watched_with ?? []).join(", "),
            });
            setEditing((prev) => !prev);
          }}
        >
          {editing
            ? "Close details"
            : tile.notes || tile.tags?.length || tile.watched_with?.length
              ? "Edit details"
              : "+ Details"}
        </button>
      </div>

      {tile.notes && !editing && <p className="watch-note-preview">{tile.notes}</p>}

      {editing && (
        <div className="accordion-shell is-open">
          <div className="accordion-inner">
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
          </div>
        </div>
      )}
    </div>
  );
}
