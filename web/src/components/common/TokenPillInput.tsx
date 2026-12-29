import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { VocabularyItem } from "../../api/client";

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
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastEmittedRef = useRef(valueText);
  const listboxId = useId();

  useEffect(() => {
    if (valueText !== lastEmittedRef.current) {
      lastEmittedRef.current = valueText;
      setCommitted(parseTokens(valueText));
      setInputValue("");
      setHighlightedIndex(-1);
    }
  }, [valueText, parseTokens]);

  useEffect(() => {
    if (!dropdownOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
        setHighlightedIndex(-1);
      }
    }
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [dropdownOpen]);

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
    setHighlightedIndex(-1);
    emit(nextCommitted, "");
  }

  function addQuickToken(rawToken: string) {
    const parsed = parseTokens(rawToken);
    if (parsed.length === 0) return;
    const nextCommitted = mergeTokens(committed, parsed, parseTokens);
    setCommitted(nextCommitted);
    setDropdownOpen(false);
    setHighlightedIndex(-1);
    emit(nextCommitted, inputValue);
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
    setHighlightedIndex(-1);
    emit(committed, nextRaw);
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

  const showSuggestions = dropdownOpen && filteredSuggestions.length > 0;

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (showSuggestions && e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < filteredSuggestions.length - 1 ? prev + 1 : 0));
    } else if (showSuggestions && e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter" && showSuggestions && highlightedIndex >= 0 && filteredSuggestions[highlightedIndex]) {
      e.preventDefault();
      addToken(filteredSuggestions[highlightedIndex].value);
    } else if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      addToken(inputValue);
    } else if (e.key === "Backspace" && !inputValue && committed.length > 0) {
      e.preventDefault();
      const nextCommitted = committed.slice(0, -1);
      setCommitted(nextCommitted);
      emit(nextCommitted, "");
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
      setHighlightedIndex(-1);
    }
  }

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

      <div
        ref={boxRef}
        className="token-pill-box"
        onBlur={(e) => {
          if (dropdownOpen && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
            setDropdownOpen(false);
            setHighlightedIndex(-1);
          }
        }}
      >
        <input
          ref={inputRef}
          type="text"
          className="input autocomplete-input"
          role="combobox"
          aria-autocomplete="list"
          aria-label={inputAriaLabel}
          aria-expanded={showSuggestions}
          aria-controls={showSuggestions ? listboxId : undefined}
          aria-activedescendant={
            showSuggestions && highlightedIndex >= 0 ? `${listboxId}-opt-${highlightedIndex}` : undefined
          }
          placeholder={placeholder}
          value={inputValue}
          disabled={disabled}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (inputValue.trim()) setDropdownOpen(true);
          }}
        />

        {showSuggestions && (
          <ul id={listboxId} className="token-suggestions-list" role="listbox" aria-label={`${label} suggestions`}>
            {filteredSuggestions.map((s, idx) => (
              <li
                key={s.value}
                id={`${listboxId}-opt-${idx}`}
                role="option"
                aria-selected={highlightedIndex === idx}
              >
                <button
                  type="button"
                  className={`token-suggestion-btn ${highlightedIndex === idx ? "highlighted" : ""}`}
                  disabled={disabled}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setHighlightedIndex(idx)}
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
              onClick={() => addQuickToken(s.value)}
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
