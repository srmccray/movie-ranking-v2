import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { VocabularyItem } from "../api/client";

type Props = {
  label: string;
  inputAriaLabel: string;
  placeholder: string;
  valueText: string;
  disabled?: boolean;
  suggestions: VocabularyItem[];
  parseTokens: (raw: string) => string[];
  tokenPrefix?: string;
  selectedListAriaLabel: string;
  removeLabelPrefix: string;
  quickLabel: string;
  onChange: (nextText: string) => void;
};

function mergeTokens(base: string[], extra: string[], parseTokens: (raw: string) => string[]): string[] {
  return parseTokens([...base, ...extra].join(", "));
}

export function TokenPillInput({
  label,
  inputAriaLabel,
  placeholder,
  valueText,
  disabled = false,
  suggestions,
  parseTokens,
  tokenPrefix = "",
  selectedListAriaLabel,
  removeLabelPrefix,
  quickLabel,
  onChange,
}: Props) {
  const [committed, setCommitted] = useState<string[]>(() => parseTokens(valueText));
  const [inputValue, setInputValue] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastEmittedRef = useRef(valueText);
  const listboxId = useId();

  useEffect(() => {
    if (valueText !== lastEmittedRef.current) {
      lastEmittedRef.current = valueText;
      setCommitted(parseTokens(valueText));
      setInputValue("");
    }
  }, [valueText, parseTokens]);

  function emit(nextCommitted: string[], nextInput: string) {
    const combined = mergeTokens(nextCommitted, parseTokens(nextInput), parseTokens).join(", ");
    lastEmittedRef.current = combined;
    onChange(combined);
  }

  function addToken(rawToken: string) {
    const parsed = parseTokens(rawToken);
    if (parsed.length === 0) return;
    const nextCommitted = mergeTokens(committed, parsed, parseTokens);
    setCommitted(nextCommitted);
    setInputValue("");
    setDropdownOpen(false);
    emit(nextCommitted, "");
  }

  function removeToken(target: string) {
    const nextCommitted = committed.filter((t) => t.toLowerCase() !== target.toLowerCase());
    setCommitted(nextCommitted);
    emit(nextCommitted, inputValue);
  }

  function handleInputChange(nextRaw: string) {
    if (nextRaw.includes(",")) {
      const parts = nextRaw.split(",");
      const toCommit = parts.slice(0, -1).join(",");
      const trailing = parts[parts.length - 1] ?? "";
      const parsed = parseTokens(toCommit);
      const nextCommitted = parsed.length > 0 ? mergeTokens(committed, parsed, parseTokens) : committed;
      setCommitted(nextCommitted);
      setInputValue(trailing.trimStart());
      setDropdownOpen(trailing.trim().length > 0);
      emit(nextCommitted, trailing);
      return;
    }
    setInputValue(nextRaw);
    setDropdownOpen(nextRaw.trim().length > 0);
    emit(committed, nextRaw);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      addToken(inputValue);
    } else if (e.key === "Backspace" && !inputValue && committed.length > 0) {
      e.preventDefault();
      const nextCommitted = committed.slice(0, -1);
      setCommitted(nextCommitted);
      emit(nextCommitted, "");
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
    }
  }

  const selectedLower = useMemo(
    () => new Set(committed.map((t) => t.toLowerCase())),
    [committed],
  );

  const unselected = useMemo(
    () => suggestions.filter((s) => !selectedLower.has(s.value.toLowerCase())),
    [suggestions, selectedLower],
  );

  const filteredSuggestions = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q) return [];
    return unselected.filter((s) => s.value.toLowerCase().includes(q)).slice(0, 6);
  }, [inputValue, unselected]);

  const quickChips = unselected.slice(0, 8);

  return (
    <div className="field-row" style={{ marginBottom: 0 }}>
      <span className="muted">{label}</span>

      {committed.length > 0 && (
        <div className="format-chips" role="list" aria-label={selectedListAriaLabel}>
          {committed.map((token) => (
            <button
              key={token}
              type="button"
              role="listitem"
              className="btn btn-chip btn-active"
              aria-label={`${removeLabelPrefix} ${token}`}
              disabled={disabled}
              onClick={() => removeToken(token)}
            >
              {tokenPrefix}
              {token} ✕
            </button>
          ))}
        </div>
      )}

      <div className="token-pill-box">
        <input
          ref={inputRef}
          type="text"
          className="input autocomplete-input"
          aria-label={inputAriaLabel}
          aria-expanded={dropdownOpen && filteredSuggestions.length > 0}
          aria-controls={listboxId}
          placeholder={placeholder}
          value={inputValue}
          disabled={disabled}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (inputValue.trim()) setDropdownOpen(true);
          }}
        />

        {dropdownOpen && filteredSuggestions.length > 0 && (
          <ul id={listboxId} className="token-suggestions-list" role="listbox" aria-label={`${label} suggestions`}>
            {filteredSuggestions.map((s) => (
              <li key={s.value} role="option" aria-selected={false}>
                <button
                  type="button"
                  className="token-suggestion-btn"
                  disabled={disabled}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    addToken(s.value);
                    inputRef.current?.focus();
                  }}
                >
                  <span>
                    {tokenPrefix}
                    {s.value}
                  </span>
                  <span className="muted">{s.count}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {quickChips.length > 0 && (
        <div className="format-chips" role="group" aria-label={quickLabel}>
          {quickChips.map((s) => (
            <button
              key={s.value}
              type="button"
              className="btn btn-chip"
              disabled={disabled}
              onClick={() => addToken(s.value)}
            >
              + {tokenPrefix}
              {s.value}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
