import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { api, type MovieSearchResult } from "../../api/client";
import { isAbortError } from "../../constants";
import { LoadingSpinner } from "./LoadingSpinner";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  onSelect: (movie: MovieSearchResult) => void;
  inputRef?: RefObject<HTMLInputElement>;
  placeholder?: string;
  ariaLabel?: string;
};

const DEBOUNCE_MS = 300;

export function MovieAutocomplete({
  onSelect,
  inputRef,
  placeholder = "Start typing a movie title to log...",
  ariaLabel = "Search movies to add",
}: Props) {
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      abortRef.current?.abort();
      setResults([]);
      setLoading(false);
      setError(null);
      setHasSearched(false);
      setMenuOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    const timer = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);

      api
        .searchMovies(trimmed, controller.signal)
        .then((res) => {
          if (controller.signal.aborted) return;
          const nextResults = res.results.slice(0, 8);
          setResults(nextResults);
          setHasSearched(true);
          setMenuOpen(nextResults.length > 0);
          setHighlightedIndex(-1);
        })
        .catch((err: unknown) => {
          if (isAbortError(err)) return;
          setError(err instanceof Error ? err.message : "Failed to search movies");
          setResults([]);
          setMenuOpen(false);
          setHasSearched(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setHighlightedIndex(-1);
      }
    }
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [menuOpen]);

  const showResults = menuOpen && results.length > 0;
  const showEmpty = hasSearched && !loading && !error && results.length === 0 && query.trim().length >= 2;

  const handleSelect = (movie: MovieSearchResult) => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && rootRef.current?.contains(active)) {
      active.blur();
    }
    setQuery("");
    setResults([]);
    setMenuOpen(false);
    setHighlightedIndex(-1);
    setHasSearched(false);
    onSelect(movie);
  };

  return (
    <div
      ref={rootRef}
      className="autocomplete-root"
      onBlur={(e) => {
        if (menuOpen && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
          setMenuOpen(false);
          setHighlightedIndex(-1);
        }
      }}
    >
      <div className="autocomplete-input-wrap">
        <input
          ref={inputRef}
          type="text"
          className="input autocomplete-input"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (results.length > 0) setMenuOpen(true);
          }}
          onKeyDown={(e) => {
            if (!showResults) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlightedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
            } else if (e.key === "Enter" && highlightedIndex >= 0 && results[highlightedIndex]) {
              e.preventDefault();
              handleSelect(results[highlightedIndex]);
            } else if (e.key === "Escape") {
              e.preventDefault();
              setMenuOpen(false);
              setHighlightedIndex(-1);
            }
          }}
          role="combobox"
          aria-label={ariaLabel}
          aria-autocomplete="list"
          aria-expanded={showResults}
          aria-controls={showResults ? listboxId : undefined}
          aria-activedescendant={
            showResults && highlightedIndex >= 0 ? `${listboxId}-opt-${highlightedIndex}` : undefined
          }
        />
        {loading && (
          <span className="autocomplete-status muted">
            <LoadingSpinner size="sm" label="Searching..." inline />
          </span>
        )}
      </div>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      {showEmpty && (
        <p className="muted autocomplete-empty" role="status">
          No movies found for "{query.trim()}".
        </p>
      )}

      {showResults && (
        <ul id={listboxId} className="autocomplete-list" role="listbox" aria-label="Matching movies">
          {results.map((movie, idx) => (
            <li
              key={movie.tmdb_id}
              id={`${listboxId}-opt-${idx}`}
              className={`autocomplete-option ${highlightedIndex === idx ? "highlighted" : ""}`}
              role="option"
              aria-selected={highlightedIndex === idx}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(movie)}
              onMouseEnter={() => setHighlightedIndex(idx)}
            >
              <PosterArtwork posterUrl={movie.poster_url} title={movie.title} size="sm" />
              <div className="autocomplete-option-body">
                <div className="autocomplete-option-title">
                  <span>{movie.title}</span>
                  {movie.year && <span className="muted"> ({movie.year})</span>}
                </div>
                <div className="muted autocomplete-option-meta">
                  {movie.director ? `Dir. ${movie.director}` : movie.genre_names.slice(0, 2).join(" · ")}
                </div>
              </div>
              {movie.watch_count > 0 && (
                <span className="badge">Watched {movie.watch_count}x</span>
              )}
              {movie.on_watchlist && movie.watch_count === 0 && (
                <span className="badge companion-pill">On Watchlist</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
