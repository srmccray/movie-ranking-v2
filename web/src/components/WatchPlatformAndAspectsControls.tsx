import {
  HOME_STARTER_PLATFORMS,
  STANDOUT_ASPECTS,
  THEATER_STARTER_PLATFORMS,
  type StandoutAspectKey,
  type WatchFormatKey,
} from "../constants";
import { useLibraryVocabulary } from "../hooks/useLibraryVocabulary";

type Props = {
  watchFormat: WatchFormatKey | "";
  watchPlatform: string;
  standoutAspects: readonly StandoutAspectKey[];
  disabled?: boolean;
  onPlatformChange: (nextPlatform: string) => void;
  onStandoutAspectsChange: (nextAspects: StandoutAspectKey[]) => void;
};

export function WatchPlatformAndAspectsControls({
  watchFormat,
  watchPlatform,
  standoutAspects,
  disabled = false,
  onPlatformChange,
  onStandoutAspectsChange,
}: Props) {
  const vocab = useLibraryVocabulary();
  const showPlatformPicker =
    watchFormat === "home" || watchFormat === "theater" || Boolean(watchPlatform.trim());

  const starters: readonly string[] =
    watchFormat === "theater"
      ? THEATER_STARTER_PLATFORMS
      : watchFormat === "home"
        ? HOME_STARTER_PLATFORMS
        : [];
  const seen = new Set(starters.map((s) => s.toLowerCase()));
  const personalExtras: string[] = [];
  for (const item of vocab.watch_platforms ?? []) {
    const key = item.value.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    personalExtras.push(item.value);
    if (personalExtras.length >= 4) break;
  }
  const platformChips = [...starters, ...personalExtras];
  const currentNorm = watchPlatform.trim().toLowerCase();

  function toggleAspect(aspect: StandoutAspectKey) {
    const has = standoutAspects.includes(aspect);
    const nextSet = new Set(standoutAspects);
    if (has) {
      nextSet.delete(aspect);
    } else {
      nextSet.add(aspect);
    }
    onStandoutAspectsChange(
      STANDOUT_ASPECTS.map((a) => a.value).filter((a) => nextSet.has(a)),
    );
  }

  return (
    <>
      {showPlatformPicker && (
        <div className="enrichment-row">
          <span className="muted">Platform:</span>
          <div className="format-chips" role="group" aria-label="Watch platform">
            {platformChips.map((chip) => {
              const active = currentNorm === chip.toLowerCase();
              return (
                <button
                  key={chip}
                  type="button"
                  className={`btn btn-chip ${active ? "btn-active" : ""}`}
                  aria-pressed={active}
                  disabled={disabled}
                  onClick={() => onPlatformChange(active ? "" : chip)}
                >
                  {chip}
                </button>
              );
            })}
            <input
              type="text"
              className="input"
              aria-label="Custom platform"
              maxLength={48}
              style={{ maxWidth: 200 }}
              placeholder={
                watchFormat === "theater"
                  ? "Or type theater / format..."
                  : "Or type service / format..."
              }
              value={watchPlatform}
              disabled={disabled}
              onChange={(e) => onPlatformChange(e.target.value)}
            />
          </div>
        </div>
      )}

      <div className="enrichment-row">
        <span className="muted">What stood out:</span>
        <div className="format-chips" role="group" aria-label="What stood out">
          {STANDOUT_ASPECTS.map((aspect) => {
            const active = standoutAspects.includes(aspect.value);
            return (
              <button
                key={aspect.value}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                disabled={disabled}
                onClick={() => toggleAspect(aspect.value)}
              >
                {aspect.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
