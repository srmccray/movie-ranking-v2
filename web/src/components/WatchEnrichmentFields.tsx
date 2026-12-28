import type { EditWatchPayload, LogWatchPayload, WatchTile } from "../api/client";
import {
  WATCH_FORMATS,
  type StandoutAspectKey,
  type WatchFormatKey,
} from "../constants";
import { useLibraryVocabulary } from "../hooks/useLibraryVocabulary";
import { TokenPillInput } from "./TokenPillInput";
import { WatchFormatIcon } from "./WatchFormatIcon";
import { WatchPlatformAndAspectsControls } from "./WatchPlatformAndAspectsControls";

export type WatchEnrichmentDraft = {
  notes: string;
  wouldNotRewatch: boolean;
  watchFormat: WatchFormatKey | "";
  watchPlatform: string;
  standoutAspects: StandoutAspectKey[];
  hasExactDate: boolean;
  isFavorite: boolean;
  tagsText: string;
  watchedWithText: string;
  recommendedByText: string;
};

type Props = {
  draft: WatchEnrichmentDraft;
  disabled?: boolean;
  showPrimaryControls?: boolean;
  showPlatformAndAspects?: boolean;
  showUndatedToggle?: boolean;
  onChange: (next: WatchEnrichmentDraft) => void;
};

export function sortPillsAlphabetically(values: readonly string[] | undefined): string[] {
  return [...(values ?? [])].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

export function parseTagsInput(tagsText: string): string[] {
  return tagsText
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function parseWatchedWithInput(watchedWithText: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of watchedWithText.split(",")) {
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
}

export function togglePersonInText(currentText: string, person: string): string {
  const existing = parseWatchedWithInput(currentText);
  const target = person.trim().toLowerCase();
  if (!target) return existing.join(", ");
  const has = existing.some((p) => p.toLowerCase() === target);
  const next = has
    ? existing.filter((p) => p.toLowerCase() !== target)
    : [...existing, person.trim().replace(/\s+/g, " ")];
  return next.join(", ");
}

export function makeEnrichmentDraft(tile: WatchTile): WatchEnrichmentDraft {
  return {
    notes: tile.notes ?? "",
    wouldNotRewatch: Boolean(tile.would_not_rewatch),
    watchFormat: tile.watch_format ?? "",
    watchPlatform: tile.watch_platform ?? "",
    standoutAspects: [...(tile.standout_aspects ?? [])],
    hasExactDate: tile.has_exact_date ?? true,
    isFavorite: Boolean(tile.is_favorite),
    tagsText: sortPillsAlphabetically(tile.tags).join(", "),
    watchedWithText: sortPillsAlphabetically(tile.watched_with).join(", "),
    recommendedByText: sortPillsAlphabetically(tile.recommended_by).join(", "),
  };
}

export function draftToWatchPayload(draft: WatchEnrichmentDraft): EditWatchPayload {
  return {
    notes: draft.notes.trim() || null,
    would_not_rewatch: draft.wouldNotRewatch,
    watch_format: draft.watchFormat || null,
    watch_platform: draft.watchPlatform.trim() || null,
    standout_aspects: draft.standoutAspects,
    has_exact_date: draft.hasExactDate,
    is_favorite: draft.isFavorite,
    tags: parseTagsInput(draft.tagsText),
    watched_with: parseWatchedWithInput(draft.watchedWithText),
    recommended_by: parseWatchedWithInput(draft.recommendedByText),
  };
}

export function applyDraftToLogWatchPayload(
  base: { tmdb_id: number; rating: number; watched_at: string },
  draft: WatchEnrichmentDraft,
): LogWatchPayload {
  const payload: LogWatchPayload = { ...base };
  if (draft.watchFormat) payload.watch_format = draft.watchFormat;
  if (draft.watchPlatform.trim()) payload.watch_platform = draft.watchPlatform.trim();
  if (draft.standoutAspects.length > 0) payload.standout_aspects = draft.standoutAspects;
  if (!draft.hasExactDate) payload.has_exact_date = false;
  if (draft.notes.trim()) payload.notes = draft.notes.trim();
  if (draft.wouldNotRewatch) payload.would_not_rewatch = true;
  if (draft.isFavorite) payload.is_favorite = true;
  const parsedTags = parseTagsInput(draft.tagsText);
  if (parsedTags.length > 0) payload.tags = parsedTags;
  const parsedWatchedWith = parseWatchedWithInput(draft.watchedWithText);
  if (parsedWatchedWith.length > 0) payload.watched_with = parsedWatchedWith;
  const parsedRecommendedBy = parseWatchedWithInput(draft.recommendedByText);
  if (parsedRecommendedBy.length > 0) payload.recommended_by = parsedRecommendedBy;
  return payload;
}

export function WatchEnrichmentFields({
  draft,
  disabled = false,
  showPrimaryControls = true,
  showPlatformAndAspects = true,
  showUndatedToggle = true,
  onChange,
}: Props) {
  const vocab = useLibraryVocabulary();

  return (
    <div className="enrichment-panel">
      {showPrimaryControls && (
        <div className="enrichment-row">
          <span className="muted">Format:</span>
          <div className="format-chips" role="group" aria-label="Watch format">
            {WATCH_FORMATS.map((fmt) => {
              const active = draft.watchFormat === fmt.value;
              return (
                <button
                  key={fmt.value}
                  type="button"
                  className={`btn btn-chip ${active ? "btn-active" : ""}`}
                  aria-pressed={active}
                  disabled={disabled}
                  onClick={() =>
                    onChange({ ...draft, watchFormat: active ? "" : fmt.value })
                  }
                >
                  <WatchFormatIcon format={fmt.value} />
                  <span>{fmt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="enrichment-row">
        {showPrimaryControls && (
          <button
            type="button"
            className={`btn btn-chip ${draft.isFavorite ? "btn-active" : ""}`}
            aria-pressed={draft.isFavorite}
            disabled={disabled}
            onClick={() => onChange({ ...draft, isFavorite: !draft.isFavorite })}
          >
            {draft.isFavorite ? "♥ Favorite" : "♡ Mark Favorite"}
          </button>
        )}

        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={draft.wouldNotRewatch}
            disabled={disabled}
            onChange={(e) => onChange({ ...draft, wouldNotRewatch: e.target.checked })}
          />
          <span>One &amp; Done (Would not rewatch)</span>
        </label>

        {showUndatedToggle && (
          <label className="checkbox-pill">
            <input
              type="checkbox"
              checked={!draft.hasExactDate}
              disabled={disabled}
              onChange={(e) => onChange({ ...draft, hasExactDate: !e.target.checked })}
            />
            <span>Seen previously (no exact date)</span>
          </label>
        )}
      </div>

      {showPlatformAndAspects && (
        <WatchPlatformAndAspectsControls
          watchFormat={draft.watchFormat}
          watchPlatform={draft.watchPlatform}
          standoutAspects={draft.standoutAspects}
          disabled={disabled}
          onPlatformChange={(nextPlatform) => onChange({ ...draft, watchPlatform: nextPlatform })}
          onStandoutAspectsChange={(nextAspects) =>
            onChange({ ...draft, standoutAspects: nextAspects })
          }
        />
      )}

      <TokenPillInput
        label="Watched with (comma-separated)"
        inputAriaLabel="Watched with"
        placeholder="Alice, Bob"
        valueText={draft.watchedWithText}
        disabled={disabled}
        suggestions={vocab.watched_with}
        parseTokens={parseWatchedWithInput}
        tokenPrefix="👤 "
        selectedListAriaLabel="Selected companions"
        removeLabelPrefix="Remove companion"
        quickLabel="Quick-add companions"
        onChange={(nextText) => onChange({ ...draft, watchedWithText: nextText })}
      />

      <TokenPillInput
        label="Tags (comma-separated)"
        inputAriaLabel="Tags"
        placeholder="comfort-movie, date-night"
        valueText={draft.tagsText}
        disabled={disabled}
        suggestions={vocab.tags}
        parseTokens={parseTagsInput}
        tokenPrefix="#"
        selectedListAriaLabel="Selected tags"
        removeLabelPrefix="Remove tag"
        quickLabel="Quick-add tags"
        onChange={(nextText) => onChange({ ...draft, tagsText: nextText })}
      />

      <TokenPillInput
        label="Recommended by (comma-separated)"
        inputAriaLabel="Recommended by"
        placeholder="Alice, Bob"
        valueText={draft.recommendedByText}
        disabled={disabled}
        suggestions={vocab.recommended_by ?? []}
        parseTokens={parseWatchedWithInput}
        tokenPrefix="👤 "
        selectedListAriaLabel="Selected recommenders"
        removeLabelPrefix="Remove recommender"
        quickLabel="Quick-add recommenders"
        onChange={(nextText) => onChange({ ...draft, recommendedByText: nextText })}
      />

      <label className="field-row" style={{ marginBottom: 0 }}>
        <span className="muted">Watch notes</span>
        <textarea
          className="input"
          rows={2}
          maxLength={1000}
          placeholder="Optional thoughts on this viewing..."
          value={draft.notes}
          disabled={disabled}
          onChange={(e) => onChange({ ...draft, notes: e.target.value })}
        />
      </label>
    </div>
  );
}
