import type { WrappedResponse } from "../api/client";
import { LoadingSpinner } from "./LoadingSpinner";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  slideId: string;
  report: WrappedResponse;
  periodLabel: string;
  isFinalSlide: boolean;
  exporting: boolean;
  downloaded: boolean;
  onDownload: () => Promise<void>;
};

export function WrappedSlideCard({
  slideId,
  report,
  periodLabel,
  isFinalSlide,
  exporting,
  downloaded,
  onDownload,
}: Props) {
  return (
    <div className="wrapped-slide-body">
      {slideId === "opening" && (
        <>
          <span className="wrapped-kicker">{periodLabel}</span>
          <h3 className="wrapped-hero-stat">{report.total_watches} Films</h3>
          <p className="wrapped-lead">
            {report.total_hours.toFixed(1)} hours watched across {report.unique_movies} unique
            movies ({report.total_rewatches} rewatches).
          </p>
          <div className="wrapped-stat-grid">
            <div className="wrapped-stat-box">
              <span className="muted">Average Rating</span>
              <strong>{report.average_rating.toFixed(2)} ★</strong>
            </div>
            <div className="wrapped-stat-box">
              <span className="muted">Longest Streak</span>
              <strong>{report.longest_streak_days} days</strong>
            </div>
            {report.peak_month && (
              <div className="wrapped-stat-box wrapped-stat-wide">
                <span className="muted">Peak Month</span>
                <strong>
                  {report.peak_month.month_name} ({report.peak_month.watch_count} watches)
                </strong>
              </div>
            )}
          </div>
        </>
      )}

      {slideId === "genres" && (
        <>
          <span className="wrapped-kicker">Your Genre Aura</span>
          <h3 className="wrapped-hero-stat">{report.archetype.title}</h3>
          <p className="wrapped-lead">{report.archetype.tagline}</p>
          <ul className="wrapped-rank-list">
            {report.genres.map((g, idx) => (
              <li key={g.genre_id} className="wrapped-rank-row">
                <span>
                  #{idx + 1} {g.genre_name}
                </span>
                <span className="rating-pill">
                  {g.watch_count} · {g.average_rating.toFixed(1)} ★
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {slideId === "credits" && (
        <>
          <span className="wrapped-kicker">Auteurs &amp; Stars</span>
          <h3 className="wrapped-hero-stat">
            {report.top_directors[0]?.name ?? report.top_cast[0]?.name ?? "Cinema Voices"}
          </h3>
          {report.top_directors.length > 0 && (
            <div>
              <h4 className="drawer-section-heading">Top Directors</h4>
              <ul className="wrapped-rank-list">
                {report.top_directors.map((d) => (
                  <li key={d.name} className="wrapped-rank-row">
                    <span>{d.name}</span>
                    <span className="rating-pill">
                      {d.watch_count}x · {d.average_rating.toFixed(1)} ★
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {report.top_cast.length > 0 && (
            <div>
              <h4 className="drawer-section-heading">Most Watched Cast</h4>
              <div className="header-actions">
                {report.top_cast.map((actor) => (
                  <span key={actor.name} className="badge">
                    {actor.name} ({actor.watch_count})
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {slideId === "eras" && (
        <>
          <span className="wrapped-kicker">Time Traveler &amp; Formats</span>
          {report.era_span ? (
            <h3 className="wrapped-hero-stat">
              {report.era_span.oldest_year} – {report.era_span.newest_year}
            </h3>
          ) : (
            <h3 className="wrapped-hero-stat">Deep Cuts</h3>
          )}
          <div className="wrapped-rank-list">
            {report.era_span && (
              <div className="wrapped-rank-row">
                <span>Span</span>
                <span>
                  {report.era_span.oldest_title} → {report.era_span.newest_title}
                </span>
              </div>
            )}
            {report.biggest_blockbuster && (
              <div className="wrapped-rank-row">
                <span>Biggest Blockbuster</span>
                <span>
                  {report.biggest_blockbuster.title} ({report.biggest_blockbuster.metric_label})
                </span>
              </div>
            )}
            {report.hidden_gem && (
              <div className="wrapped-rank-row">
                <span>Hidden Gem</span>
                <span>
                  {report.hidden_gem.title} ({report.hidden_gem.metric_label})
                </span>
              </div>
            )}
            {report.format_breakdown.length > 0 && (
              <div className="wrapped-rank-row">
                <span>Formats</span>
                <span>
                  {report.format_breakdown
                    .map((f) => `${f.watch_format}: ${f.count}`)
                    .join(" · ")}
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {slideId === "podium" && (
        <>
          <span className="wrapped-kicker">Hall of Fame</span>
          <h3 className="wrapped-hero-stat">Top Rated Podium</h3>
          <div className="wrapped-podium-list">
            {report.podium.map((movie, idx) => (
              <div key={movie.movie_id} className="wrapped-podium-row">
                <PosterArtwork posterUrl={movie.poster_url} title={movie.title} size="sm" />
                <div className="wrapped-podium-info">
                  <strong>
                    #{idx + 1} {movie.title}
                    {movie.year ? ` (${movie.year})` : ""}
                  </strong>
                  <span className="muted">
                    {movie.rating} ★ {movie.is_favorite ? "· ♥ Favorite" : ""} ·{" "}
                    {movie.watch_count} watch{movie.watch_count === 1 ? "" : "es"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {isFinalSlide && (
        <div className="wrapped-share-bar">
          <button
            type="button"
            className="btn btn-primary"
            disabled={exporting}
            onClick={() => void onDownload()}
          >
            {exporting ? (
              <LoadingSpinner size="sm" label="Rendering PNG..." inline />
            ) : (
              "Download Summary Card"
            )}
          </button>
          {downloaded && (
            <span className="badge" role="status">
              Summary card downloaded
            </span>
          )}
        </div>
      )}
    </div>
  );
}
