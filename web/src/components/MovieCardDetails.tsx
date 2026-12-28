import { useEffect, useState } from "react";
import { api, type EditWatchPayload, type WatchTile } from "../api/client";
import { AnimatedAccordion } from "./AnimatedAccordion";
import { LoadingSpinner } from "./LoadingSpinner";
import {
  WatchEnrichmentFields,
  draftToWatchPayload,
  makeEnrichmentDraft,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";
import { WatchPillsRow } from "./WatchPillsRow";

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
  const [draft, setDraft] = useState<WatchEnrichmentDraft>(() => makeEnrichmentDraft(tile));

  useEffect(() => {
    if (!editing) {
      setDraft(makeEnrichmentDraft(tile));
    }
  }, [tile, editing]);

  async function handleSave() {
    setSubmitting(true);
    try {
      const payload = draftToWatchPayload(draft);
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
        <WatchPillsRow
          watchFormat={tile.watch_format}
          watchPlatform={tile.watch_platform}
          standoutAspects={tile.standout_aspects}
          wouldNotRewatch={tile.would_not_rewatch}
          tags={tile.tags}
          watchedWith={tile.watched_with}
        />
        <button
          type="button"
          className="btn-link"
          disabled={saving || submitting}
          onClick={() => {
            setDraft(makeEnrichmentDraft(tile));
            setEditing((prev) => !prev);
          }}
        >
          {editing
            ? "Close details"
            : tile.notes ||
                tile.would_not_rewatch ||
                tile.watch_platform ||
                tile.standout_aspects?.length ||
                tile.tags?.length ||
                tile.watched_with?.length
              ? "Edit details"
              : "+ Details"}
        </button>
      </div>

      {tile.notes && !editing && <p className="watch-note-preview">{tile.notes}</p>}

      <AnimatedAccordion open={editing}>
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
      </AnimatedAccordion>
    </div>
  );
}
