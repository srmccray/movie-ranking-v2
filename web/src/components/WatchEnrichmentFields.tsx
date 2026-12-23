import { useEffect, useState } from "react";
import { api, type LibraryVocabulary } from "../api/client";
import { TokenPillInput } from "./TokenPillInput";
import { WatchFormatIcon } from "./WatchFormatIcon";

export const WATCH_FORMATS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "theater", label: "Theater" },
  { value: "home", label: "Home" },
  { value: "airplane", label: "Airplane" },
];

export type WatchEnrichmentDraft = {
  notes: string;
  wouldNotRewatch: boolean;
  watchFormat: string;
  isFavorite: boolean;
  tagsText: string;
  watchedWithText: string;
};

type Props = {
  draft: WatchEnrichmentDraft;
  disabled?: boolean;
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

export function WatchEnrichmentFields({ draft, disabled = false, onChange }: Props) {
  const [vocab, setVocab] = useState<LibraryVocabulary>({ tags: [], watched_with: [] });

  useEffect(() => {
    let active = true;
    api
      .getVocabulary()
      .then((data) => {
        if (active) setVocab(data);
      })
      .catch(() => {
        // Non-blocking: freeform entry still works if vocabulary fetch fails
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="enrichment-panel">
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

      <div className="enrichment-row">
        <button
          type="button"
          className={`btn btn-chip ${draft.isFavorite ? "btn-active" : ""}`}
          aria-pressed={draft.isFavorite}
          disabled={disabled}
          onClick={() => onChange({ ...draft, isFavorite: !draft.isFavorite })}
        >
          {draft.isFavorite ? "♥ Favorite" : "♡ Mark Favorite"}
        </button>

        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={draft.wouldNotRewatch}
            disabled={disabled}
            onChange={(e) => onChange({ ...draft, wouldNotRewatch: e.target.checked })}
          />
          <span>One &amp; Done (Would not rewatch)</span>
        </label>
      </div>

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
