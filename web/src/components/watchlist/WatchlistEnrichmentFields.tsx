import { useLibraryVocabulary } from "../../hooks/useLibraryVocabulary";
import { TokenPillInput } from "../common/TokenPillInput";
import { parseTagsInput, parseWatchedWithInput } from "../library/WatchEnrichmentFields";

type Props = {
  title: string;
  enabled?: boolean;
  disabled?: boolean;
  recByText: string;
  tagsText: string;
  notes: string;
  onRecByChange: (next: string) => void;
  onTagsChange: (next: string) => void;
  onNotesChange: (next: string) => void;
};

export function WatchlistEnrichmentFields({
  title,
  enabled = true,
  disabled = false,
  recByText,
  tagsText,
  notes,
  onRecByChange,
  onTagsChange,
  onNotesChange,
}: Props) {
  const vocab = useLibraryVocabulary(enabled);
  const peopleSuggestions = vocab.recommended_by?.length
    ? vocab.recommended_by
    : vocab.watched_with;
  const tagSuggestions = vocab.watchlist_tags?.length ? vocab.watchlist_tags : vocab.tags;

  return (
    <div className="enrichment-panel">
      <TokenPillInput
        label="Recommended by (comma-separated)"
        inputAriaLabel={`Recommended by for ${title}`}
        placeholder="Alice, Bob"
        valueText={recByText}
        disabled={disabled}
        suggestions={peopleSuggestions}
        parseTokens={parseWatchedWithInput}
        tokenPrefix="👤 "
        selectedListAriaLabel="Selected recommenders"
        removeLabelPrefix="Remove recommender"
        quickLabel="Quick-add recommenders"
        onChange={onRecByChange}
      />

      <TokenPillInput
        label="Tags (comma-separated)"
        inputAriaLabel={`Tags for ${title}`}
        placeholder="date-night, sci-fi"
        valueText={tagsText}
        disabled={disabled}
        suggestions={tagSuggestions}
        parseTokens={parseTagsInput}
        tokenPrefix="#"
        selectedListAriaLabel="Selected tags"
        removeLabelPrefix="Remove tag"
        quickLabel="Quick-add tags"
        onChange={onTagsChange}
      />

      <label className="field-row" style={{ marginBottom: 0 }}>
        <span className="muted">Recommendation notes</span>
        <textarea
          className="input"
          aria-label={`Recommendation notes for ${title}`}
          rows={2}
          maxLength={1000}
          placeholder="Optional thoughts or streaming availability..."
          value={notes}
          disabled={disabled}
          onChange={(e) => onNotesChange(e.target.value)}
        />
      </label>
    </div>
  );
}
