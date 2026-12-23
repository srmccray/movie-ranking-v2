import type { AnalyticsDashboardResponse, DrilldownKind } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
  stacked?: boolean;
};

export function AnalyticsPeopleCards({
  dashboard,
  onInspectMovie,
  onDrilldown,
  stacked = false,
}: Props) {
  return (
    <div className={stacked ? "analytics-bento-col" : "analytics-bento-grid"}>
      <div className="card">
        <h2 className="card-title">Top Directors</h2>
        {dashboard.top_directors.length === 0 ? (
          <p className="muted">No director credits cached in this scope yet.</p>
        ) : (
          <div className="calibration-grid">
            {dashboard.top_directors.map((d) => (
              <button
                key={d.name}
                type="button"
                className="deep-dive-poster-btn"
                aria-label={`Inspect films directed by ${d.name}`}
                onClick={(e) => onDrilldown("director", d.name, e.currentTarget)}
              >
                <PosterArtwork posterUrl={d.anchor_poster_url} title={d.anchor_title} size="sm" />
                <div className="deep-dive-poster-meta">
                  <strong>{d.name}</strong>
                  <span className="muted">
                    {d.watches}x · {d.average_rating.toFixed(1)} ★ · {d.anchor_title}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Most-Watched Cast</h2>
        {dashboard.top_cast.length === 0 ? (
          <p className="muted">No cast credits cached in this scope yet.</p>
        ) : (
          <div className="calibration-grid">
            {dashboard.top_cast.map((actor) => (
              <button
                key={actor.name}
                type="button"
                className="deep-dive-poster-btn"
                aria-label={`Inspect films featuring ${actor.name}`}
                onClick={(e) => onDrilldown("cast", actor.name, e.currentTarget)}
              >
                <PosterArtwork
                  posterUrl={actor.anchor_poster_url}
                  title={actor.anchor_title}
                  size="sm"
                />
                <div className="deep-dive-poster-meta">
                  <strong>{actor.name}</strong>
                  <span className="muted">
                    {actor.watches}x · {actor.average_rating.toFixed(1)} ★ · {actor.anchor_title}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {dashboard.top_rewatched.length > 0 && (
        <div className="card">
          <h2 className="card-title">Most-Rewatched Films</h2>
          <div className="calibration-grid">
            {dashboard.top_rewatched.map((m) => (
              <button
                key={m.movie_id}
                type="button"
                className="deep-dive-poster-btn"
                aria-label={`Inspect rewatched film ${m.title}`}
                onClick={(e) => onInspectMovie(m.movie_id, e.currentTarget)}
              >
                <PosterArtwork posterUrl={m.poster_url} title={m.title} size="sm" />
                <div className="deep-dive-poster-meta">
                  <strong>{m.title}</strong>
                  <span className="muted">
                    {m.watches} watches · {m.average_rating.toFixed(1)} ★
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
