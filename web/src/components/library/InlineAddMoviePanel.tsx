import { useRef, type RefObject } from "react";
import type { MovieSearchResult } from "../../api/client";
import { useLogWatchComposer } from "../../hooks/useLogWatchComposer";
import { LogWatchModal, type SelectedWatchMovie } from "./LogWatchModal";
import { MovieAutocomplete } from "../common/MovieAutocomplete";

type Props = {
  onSaved: () => Promise<void>;
  searchInputRef?: RefObject<HTMLInputElement>;
};

function toSelected(movie: MovieSearchResult): SelectedWatchMovie {
  return {
    tmdb_id: movie.tmdb_id,
    title: movie.title,
    year: movie.year ?? null,
    poster_url: movie.poster_url ?? null,
    watch_count: movie.watch_count,
  };
}

export function InlineAddMoviePanel({ onSaved, searchInputRef }: Props) {
  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const activeInputRef = searchInputRef ?? internalInputRef;
  const composer = useLogWatchComposer(onSaved, activeInputRef);

  return (
    <>
      <section className="card inline-composer-bar" aria-label="Add a watched movie">
        <div className="inline-composer-header">
          <h2 className="card-title">Log a Movie</h2>
          <span className="muted">Search by title to log a watch or rewatch</span>
        </div>

        <MovieAutocomplete
          inputRef={activeInputRef}
          onSelect={(movie) => composer.openForMovie(toSelected(movie))}
        />
      </section>

      <LogWatchModal {...composer.modalProps} />
    </>
  );
}
