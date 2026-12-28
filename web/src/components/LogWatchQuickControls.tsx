import { WATCH_FORMATS } from "../constants";
import { useLibraryVocabulary } from "../hooks/useLibraryVocabulary";
import {
  parseWatchedWithInput,
  togglePersonInText,
  type WatchEnrichmentDraft,
} from "./WatchEnrichmentFields";
import { WatchFormatIcon } from "./WatchFormatIcon";
import { WatchPlatformAndAspectsControls } from "./WatchPlatformAndAspectsControls";

type Props = {
  enrichment: WatchEnrichmentDraft;
  recommendedBy?: readonly string[];
  disabled?: boolean;
  onEnrichmentChange: (next: WatchEnrichmentDraft) => void;
};

export function LogWatchQuickControls({
  enrichment,
  recommendedBy = [],
  disabled = false,
  onEnrichmentChange,
}: Props) {
  const vocab = useLibraryVocabulary();
  const selectedCompanions = new Set(
    parseWatchedWithInput(enrichment.watchedWithText).map((p) => p.toLowerCase()),
  );
  const recLowerSet = new Set(recommendedBy.map((r) => r.trim().toLowerCase()).filter(Boolean));
  const frequentCompanions = vocab.watched_with
    .filter((item) => !recLowerSet.has(item.value.toLowerCase()))
    .slice(0, 4);

  return (
    <>
      <div className="enrichment-row">
        <div className="format-chips" role="group" aria-label="Watch format">
          {WATCH_FORMATS.map((fmt) => {
            const isSelected = enrichment.watchFormat === fmt.value;
            return (
              <button
                key={fmt.value}
                type="button"
                className={`btn btn-chip ${isSelected ? "btn-active" : ""}`}
                aria-pressed={isSelected}
                disabled={disabled}
                onClick={() =>
                  onEnrichmentChange({
                    ...enrichment,
                    watchFormat: isSelected ? "" : fmt.value,
                  })
                }
              >
                <WatchFormatIcon format={fmt.value} />
                <span>{fmt.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className={`btn btn-chip ${enrichment.isFavorite ? "btn-active" : ""}`}
          aria-pressed={enrichment.isFavorite}
          disabled={disabled}
          onClick={() =>
            onEnrichmentChange({ ...enrichment, isFavorite: !enrichment.isFavorite })
          }
        >
          {enrichment.isFavorite ? "♥ Favorite" : "♡ Mark Favorite"}
        </button>
      </div>

      <WatchPlatformAndAspectsControls
        watchFormat={enrichment.watchFormat}
        watchPlatform={enrichment.watchPlatform}
        standoutAspects={enrichment.standoutAspects}
        disabled={disabled}
        onPlatformChange={(nextPlatform) =>
          onEnrichmentChange({ ...enrichment, watchPlatform: nextPlatform })
        }
        onStandoutAspectsChange={(nextAspects) =>
          onEnrichmentChange({ ...enrichment, standoutAspects: nextAspects })
        }
      />

      {recommendedBy.length > 0 && (
        <div className="enrichment-row">
          <span className="muted">Recommended by</span>
          <div
            className="format-chips"
            role="group"
            aria-label="Recommender companion carry-over"
          >
            {recommendedBy.map((rec) => {
              const isSelected = selectedCompanions.has(rec.toLowerCase());
              return (
                <button
                  key={rec}
                  type="button"
                  className={`btn btn-chip ${isSelected ? "btn-active" : ""}`}
                  aria-pressed={isSelected}
                  disabled={disabled}
                  onClick={() =>
                    onEnrichmentChange({
                      ...enrichment,
                      watchedWithText: togglePersonInText(enrichment.watchedWithText, rec),
                    })
                  }
                >
                  {isSelected ? "✓" : "+"} 👤 {rec}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {frequentCompanions.length > 0 && (
        <div className="enrichment-row">
          <span className="muted">With:</span>
          <div className="format-chips" role="group" aria-label="Frequent companions">
            {frequentCompanions.map((item) => {
              const isSelected = selectedCompanions.has(item.value.toLowerCase());
              return (
                <button
                  key={item.value}
                  type="button"
                  className={`btn btn-chip ${isSelected ? "btn-active" : ""}`}
                  aria-pressed={isSelected}
                  disabled={disabled}
                  onClick={() =>
                    onEnrichmentChange({
                      ...enrichment,
                      watchedWithText: togglePersonInText(
                        enrichment.watchedWithText,
                        item.value,
                      ),
                    })
                  }
                >
                  👤 {item.value}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
