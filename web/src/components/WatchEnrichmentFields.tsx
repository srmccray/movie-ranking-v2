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
                {fmt.label}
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

      <label className="field-row" style={{ marginBottom: 0 }}>
        <span className="muted">Watched with (comma-separated)</span>
        <input
          type="text"
          className="input"
          aria-label="Watched with"
          placeholder="Alice, Bob"
          value={draft.watchedWithText}
          disabled={disabled}
          onChange={(e) => onChange({ ...draft, watchedWithText: e.target.value })}
        />
      </label>

      {parseWatchedWithInput(draft.watchedWithText).length > 0 && (
        <div className="format-chips" role="list" aria-label="Selected companions">
          {parseWatchedWithInput(draft.watchedWithText).map((person) => (
            <button
              key={person}
              type="button"
              role="listitem"
              className="btn btn-chip btn-active"
              aria-label={`Remove companion ${person}`}
              disabled={disabled}
              onClick={() => {
                const next = parseWatchedWithInput(draft.watchedWithText).filter(
                  (p) => p.toLowerCase() !== person.toLowerCase(),
                );
                onChange({ ...draft, watchedWithText: next.join(", ") });
              }}
            >
              👤 {person} ✕
            </button>
          ))}
        </div>
      )}

      <label className="field-row" style={{ marginBottom: 0 }}>
        <span className="muted">Tags (comma-separated)</span>
        <input
          type="text"
          className="input"
          placeholder="comfort-movie, date-night"
          value={draft.tagsText}
          disabled={disabled}
          onChange={(e) => onChange({ ...draft, tagsText: e.target.value })}
        />
      </label>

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
