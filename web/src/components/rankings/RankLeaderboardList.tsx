import type { RankedMovieItem } from "../../api/client";
import { formatRating } from "../../constants";
import { TMDB_GENRE_OPTIONS } from "../../utils/genreRadar";
import { PosterArtwork } from "../common/PosterArtwork";

type Props = {
  items: ReadonlyArray<RankedMovieItem>;
  availableYears: ReadonlyArray<number>;
  yearFilter: number | undefined;
  genreFilter: number | undefined;
  reorderingId: string | null;
  onYearChange: (year: number | undefined) => void;
  onGenreChange: (genreId: number | undefined) => void;
  onResetScope: () => void;
  onMove: (movieId: string, newPosition: number) => Promise<void>;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement) => void;
};

export function RankLeaderboardList({
  items,
  availableYears,
  yearFilter,
  genreFilter,
  reorderingId,
  onYearChange,
  onGenreChange,
  onResetScope,
  onMove,
  onInspectMovie,
}: Props) {
  const isAllTime = yearFilter === undefined && genreFilter === undefined;

  return (
    <section className="card rank-leaderboard-card" aria-label="Personal ranked leaderboard">
      <div className="section-header" style={{ marginBottom: "var(--space-2)" }}>
        <div>
          <h3 className="card-title">Personal Leaderboard (#1–#{items.length || 1})</h3>
          <p className="muted" style={{ fontSize: "0.84rem" }}>
            {isAllTime
              ? "Tier-seeded from your half-star ratings and refined by head-to-head duels."
              : "Scoped view preserves your relative head-to-head order."}
          </p>
        </div>

        <div className="header-actions" style={{ flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn btn-chip ${isAllTime ? "btn-active" : ""}`}
            aria-pressed={isAllTime}
            onClick={onResetScope}
          >
            All-Time
          </button>
          <select
            className="input"
            aria-label="Filter leaderboard by year"
            value={yearFilter ?? ""}
            onChange={(e) =>
              onYearChange(e.target.value ? Number(e.target.value) : undefined)
            }
          >
            <option value="">All Years</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
          <select
            className="input"
            aria-label="Filter leaderboard by genre"
            value={genreFilter ?? ""}
            onChange={(e) =>
              onGenreChange(e.target.value ? Number(e.target.value) : undefined)
            }
          >
            <option value="">All Genres</option>
            {TMDB_GENRE_OPTIONS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="muted">No ranked movies match this scope yet.</p>
      ) : (
        <ol className="rank-leaderboard-list">
          {items.map((item, idx) => (
            <li key={item.movie_id} className="rank-leaderboard-row">
              <div className="rank-leaderboard-left">
                <span className="badge rank-position-badge">#{item.scoped_rank}</span>
                <PosterArtwork posterUrl={item.poster_url} title={item.title} size="sm" />
                <div>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={(e) => onInspectMovie(item.movie_id, e.currentTarget)}
                  >
                    {item.title}
                  </button>
                  <div className="muted" style={{ fontSize: "0.82rem" }}>
                    {item.year ?? "—"}
                    {item.director ? ` · Dir. ${item.director}` : ""} ·{" "}
                    <span className="rating-pill">{formatRating(item.current_rating)} ★</span> ·{" "}
                    {item.duel_wins}W–{item.duel_losses}L
                    {!isAllTime ? ` · Global #${item.global_rank}` : ""}
                  </div>
                </div>
              </div>

              {isAllTime && (
                <div className="header-actions">
                  <button
                    type="button"
                    className="btn btn-chip"
                    aria-label={`Move ${item.title} up`}
                    disabled={idx === 0 || reorderingId !== null}
                    onClick={() => void onMove(item.movie_id, item.global_rank - 1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-chip"
                    aria-label={`Move ${item.title} down`}
                    disabled={idx === items.length - 1 || reorderingId !== null}
                    onClick={() => void onMove(item.movie_id, item.global_rank + 1)}
                  >
                    ↓
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
