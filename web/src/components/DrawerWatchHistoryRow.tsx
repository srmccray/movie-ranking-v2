import { useEffect, useState } from "react";
import {
  api,
  type MovieDetailResponse,
  type WatchFilters,
  type WatchlistFilters,
} from "../api/client";
import { formatRating, todayDateInput } from "../constants";
import { AnimatedAccordion } from "./AnimatedAccordion";
import { ConfirmDeleteControl } from "./ConfirmDeleteControl";
import { LoadingSpinner } from "./LoadingSpinner";
import { StarRating } from "./StarRating";
import {
  WatchEnrichmentFields,
  draftToWatchPayload,
  sortPillsAlphabetically,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";
import { WatchPillsRow } from "./WatchPillsRow";

export type DrawerFilterTarget =
  | { target: "movies"; filters: WatchFilters }
  | { target: "watchlist"; filters: WatchlistFilters };

type WatchItem = MovieDetailResponse["watches"][number];

function makeDrawerWatchDraft(watch: WatchItem, detail: MovieDetailResponse): WatchEnrichmentDraft {
  return {
    notes: watch.notes ?? "",
    wouldNotRewatch: Boolean(watch.would_not_rewatch),
    watchFormat: watch.watch_format ?? "",
    watchPlatform: watch.watch_platform ?? "",
    standoutAspects: [...(watch.standout_aspects ?? [])],
    hasExactDate: watch.has_exact_date ?? true,
    isFavorite: Boolean(detail.is_favorite),
    tagsText: sortPillsAlphabetically(detail.tags).join(", "),
    watchedWithText: sortPillsAlphabetically(watch.watched_with).join(", "),
    recommendedByText: sortPillsAlphabetically(detail.recommended_by).join(", "),
  };
}

type Props = {
  watch: WatchItem;
  watchNumber: number;
  detail: MovieDetailResponse;
  canMutate: boolean;
  onMutated: () => Promise<void>;
  onFilterLink?: (link: DrawerFilterTarget) => void;
};

export function DrawerWatchHistoryRow({
  watch,
  watchNumber,
  detail,
  canMutate,
  onMutated,
  onFilterLink,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftRating, setDraftRating] = useState(watch.rating);
  const [draftDate, setDraftDate] = useState(watch.watched_at.slice(0, 10));
  const [draft, setDraft] = useState<WatchEnrichmentDraft>(() => makeDrawerWatchDraft(watch, detail));
  const maxDate = todayDateInput();

  useEffect(() => {
    if (!editing) {
      setDraftRating(watch.rating);
      setDraftDate(watch.watched_at.slice(0, 10));
      setDraft(makeDrawerWatchDraft(watch, detail));
    }
  }, [watch, detail, editing]);

  async function handleSave() {
    setBusy(true);
    setError(null);
    try {
      await api.editWatch(watch.id, {
        ...draftToWatchPayload(draft),
        rating: draftRating,
        ...(draft.hasExactDate && draftDate ? { watched_at: `${draftDate}T12:00:00Z` } : {}),
      });
      setEditing(false);
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save watch");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="drawer-watch-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
      <div className="header-actions" style={{ justifyContent: "space-between", width: "100%" }}>
        <div>
          <div>
            Watch #{watchNumber} ·{" "}
            {watch.has_exact_date === false ? "Seen previously" : watch.watched_at.slice(0, 10)}
            <WatchPillsRow
              watchFormat={watch.watch_format}
              watchPlatform={watch.watch_platform}
              standoutAspects={watch.standout_aspects}
              wouldNotRewatch={watch.would_not_rewatch}
              watchedWith={watch.watched_with}
              showTags={false}
              inlineMargin
              onCompanionClick={
                onFilterLink
                  ? (person) => onFilterLink({ target: "movies", filters: { watched_with: person } })
                  : undefined
              }
            />
          </div>
          {watch.notes && !editing && (
            <p className="watch-note-preview" style={{ marginTop: 4 }}>
              {watch.notes}
            </p>
          )}
        </div>

        <div className="header-actions">
          <span className="rating-pill">{formatRating(watch.rating)} ★</span>
          {canMutate && (
            <>
              <button
                type="button"
                className="btn btn-chip"
                aria-expanded={editing}
                aria-label={editing ? `Close edit for Watch #${watchNumber}` : `Edit Watch #${watchNumber}`}
                disabled={busy}
                onClick={() => {
                  setDraftRating(watch.rating);
                  setDraftDate(watch.watched_at.slice(0, 10));
                  setDraft(makeDrawerWatchDraft(watch, detail));
                  setEditing((prev) => !prev);
                }}
              >
                {editing ? "Close" : "Edit"}
              </button>
              <ConfirmDeleteControl
                disabled={busy}
                onConfirmDelete={async () => {
                  setBusy(true);
                  setError(null);
                  try {
                    await api.deleteWatch(watch.id);
                    await onMutated();
                  } finally {
                    setBusy(false);
                  }
                }}
                onError={setError}
              />
            </>
          )}
        </div>
      </div>

      {canMutate && (
        <AnimatedAccordion open={editing}>
          <div className="card-enrichment-editor" style={{ marginTop: 8 }}>
            <div className="header-actions">
              <StarRating
                value={draftRating}
                disabled={busy}
                label={`Rating for Watch #${watchNumber}`}
                onChange={setDraftRating}
              />
              {draft.hasExactDate && (
                <input
                  type="date"
                  className="input"
                  aria-label={`Watch date for Watch #${watchNumber}`}
                  value={draftDate}
                  max={maxDate}
                  disabled={busy}
                  onChange={(e) => setDraftDate(e.target.value)}
                />
              )}
            </div>
            <WatchEnrichmentFields draft={draft} disabled={busy} onChange={setDraft} />
            <div className="header-actions">
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => void handleSave()}
              >
                {busy ? <LoadingSpinner size="sm" label="Saving..." inline /> : "Save Changes"}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </AnimatedAccordion>
      )}

      {error && (
        <div className="error-banner" role="alert" style={{ marginTop: 6 }}>
          {error}
        </div>
      )}
    </li>
  );
}
