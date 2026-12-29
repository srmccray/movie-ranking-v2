import { useCallback, useEffect, useRef, useState } from "react";
import {
  api,
  type DuelPair,
  type LeaderboardResponse,
  type RankedMovieItem,
} from "../../api/client";
import { formatRating } from "../../constants";
import { LoadingSpinner } from "../common/LoadingSpinner";
import { PosterArtwork } from "../common/PosterArtwork";
import { RankLeaderboardList } from "./RankLeaderboardList";

type Props = {
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
};

function DuelContenderCard({
  movie,
  sideLabel,
  shortcutHint,
  busy,
  onChoose,
  onInspect,
}: {
  movie: RankedMovieItem;
  sideLabel: string;
  shortcutHint: string;
  busy: boolean;
  onChoose: () => void;
  onInspect: (triggerEl: HTMLElement) => void;
}) {
  return (
    <article className="card duel-card">
      <div className="duel-card-meta">
        <span className="badge">{sideLabel}</span>
        <span className="muted" style={{ fontSize: "0.82rem" }}>
          Global #{movie.global_rank} · {shortcutHint}
        </span>
      </div>
      <div className="duel-card-body">
        <PosterArtwork posterUrl={movie.poster_url} title={movie.title} size="md" />
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <button
            type="button"
            className="btn-link"
            style={{ textAlign: "left", fontSize: "1.05rem", fontWeight: 600 }}
            onClick={(e) => onInspect(e.currentTarget)}
          >
            {movie.title}
          </button>
          <span className="muted" style={{ fontSize: "0.86rem" }}>
            {movie.year ?? "—"}
            {movie.director ? ` · Dir. ${movie.director}` : ""}
          </span>
          <span className="rating-pill">{formatRating(movie.current_rating)} ★</span>
        </div>
      </div>
      <button
        type="button"
        className="btn btn-primary duel-prefer-btn"
        disabled={busy}
        onClick={onChoose}
      >
        Prefer {movie.title}
      </button>
    </article>
  );
}

export function RankArenaView({ onInspectMovie }: Props) {
  const [board, setBoard] = useState<LeaderboardResponse | null>(null);
  const [pair, setPair] = useState<DuelPair | null>(null);
  const [yearFilter, setYearFilter] = useState<number | undefined>(undefined);
  const [genreFilter, setGenreFilter] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [busyDuel, setBusyDuel] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const excludedRef = useRef<string[]>([]);

  const loadState = useCallback(
    async (yr: number | undefined, genre: number | undefined, includeDuel: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const nextBoard = await api.getRankings({ year: yr, genre_id: genre });
        setBoard(nextBoard);
        if (includeDuel) {
          const nextDuel = await api.getNextDuel(excludedRef.current);
          setPair(nextDuel.pair);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load rankings");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadState(yearFilter, genreFilter, true);
  }, [loadState, yearFilter, genreFilter]);

  const handleChooseWinner = useCallback(
    async (winnerMovieId: string) => {
      if (!pair || busyDuel) return;
      setBusyDuel(true);
      setError(null);
      try {
        await api.recordDuel({
          left_movie_id: pair.left.movie_id,
          right_movie_id: pair.right.movie_id,
          winner_movie_id: winnerMovieId,
          skipped: false,
        });
        await loadState(yearFilter, genreFilter, true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to record duel");
      } finally {
        setBusyDuel(false);
      }
    },
    [pair, busyDuel, loadState, yearFilter, genreFilter],
  );

  const handleSkip = useCallback(async () => {
    if (!pair || busyDuel) return;
    setBusyDuel(true);
    setError(null);
    const pairToken = `${pair.left.movie_id}:${pair.right.movie_id}`;
    excludedRef.current = [...excludedRef.current, pairToken];
    try {
      await api.recordDuel({
        left_movie_id: pair.left.movie_id,
        right_movie_id: pair.right.movie_id,
        skipped: true,
      });
      const nextDuel = await api.getNextDuel(excludedRef.current);
      setPair(nextDuel.pair);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to skip matchup");
    } finally {
      setBusyDuel(false);
    }
  }, [pair, busyDuel]);

  useEffect(() => {
    if (!pair || busyDuel) return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        void handleChooseWinner(pair!.left.movie_id);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        void handleChooseWinner(pair!.right.movie_id);
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault();
        void handleSkip();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pair, busyDuel, handleChooseWinner, handleSkip]);

  if (loading && !board) {
    return (
      <div className="card loading-state-card" aria-busy="true">
        <LoadingSpinner size="md" label="Loading your personal rankings..." />
      </div>
    );
  }

  return (
    <div className="rank-arena-stack">
      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      <section className="card" aria-label="Head-to-head duel arena">
        <div className="section-header" style={{ marginBottom: "var(--space-2)" }}>
          <div>
            <h2 className="card-title">Head-to-Head Duel Arena</h2>
            <p className="muted" style={{ fontSize: "0.86rem" }}>
              Break rating ties on demand. Use ← / → to pick a winner or S to skip.{" "}
              {board ? `(${board.total_duels} duels completed)` : ""}
            </p>
          </div>
          {pair && (
            <button
              type="button"
              className="btn"
              disabled={busyDuel}
              onClick={() => void handleSkip()}
            >
              Skip Matchup
            </button>
          )}
        </div>

        {pair ? (
          <div className="duel-arena-grid">
            <DuelContenderCard
              movie={pair.left}
              sideLabel="Contender A"
              shortcutHint="Press ←"
              busy={busyDuel}
              onChoose={() => void handleChooseWinner(pair.left.movie_id)}
              onInspect={(el) => onInspectMovie(pair.left.movie_id, el)}
            />
            <DuelContenderCard
              movie={pair.right}
              sideLabel="Contender B"
              shortcutHint="Press →"
              busy={busyDuel}
              onChoose={() => void handleChooseWinner(pair.right.movie_id)}
              onInspect={(el) => onInspectMovie(pair.right.movie_id, el)}
            />
          </div>
        ) : (
          <p className="muted">
            {(board?.total_ranked ?? 0) < 2
              ? "Log at least 2 watched movies to start head-to-head duels."
              : "All available matchups in this session have been compared or skipped!"}
          </p>
        )}
      </section>

      {board && (
        <RankLeaderboardList
          items={board.items}
          availableYears={board.available_years}
          yearFilter={yearFilter}
          genreFilter={genreFilter}
          reorderingId={reorderingId}
          onYearChange={setYearFilter}
          onGenreChange={setGenreFilter}
          onResetScope={() => {
            setYearFilter(undefined);
            setGenreFilter(undefined);
          }}
          onInspectMovie={onInspectMovie}
          onMove={async (movieId, newPosition) => {
            setReorderingId(movieId);
            setError(null);
            try {
              const updated = await api.reorderRanking(movieId, newPosition);
              setBoard(updated);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to reorder rank");
            } finally {
              setReorderingId(null);
            }
          }}
        />
      )}
    </div>
  );
}
