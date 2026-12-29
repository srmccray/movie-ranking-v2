import type { AnalyticsDashboardResponse, DrilldownKind } from "../../api/client";
import { PosterCalloutButton } from "./AnalyticsPrimitives";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
};

export function AnalyticsPeopleCards({ dashboard, onInspectMovie, onDrilldown }: Props) {
  return (
    <div className="analytics-bento-col">
      <div className="card">
        <h2 className="card-title">Top Directors</h2>
        {dashboard.top_directors.length === 0 ? (
          <p className="muted">No director credits cached in this scope yet.</p>
        ) : (
          <div className="calibration-grid">
            {dashboard.top_directors.map((d) => (
              <PosterCalloutButton
                key={d.name}
                posterUrl={d.anchor_poster_url}
                posterTitle={d.anchor_title}
                title={d.name}
                meta={`${d.watches}x · ${d.average_rating.toFixed(1)} ★ · ${d.anchor_title}`}
                ariaLabel={`Inspect films directed by ${d.name}`}
                onClick={(el) => onDrilldown("director", d.name, el)}
              />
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
              <PosterCalloutButton
                key={actor.name}
                posterUrl={actor.anchor_poster_url}
                posterTitle={actor.anchor_title}
                title={actor.name}
                meta={`${actor.watches}x · ${actor.average_rating.toFixed(1)} ★ · ${actor.anchor_title}`}
                ariaLabel={`Inspect films featuring ${actor.name}`}
                onClick={(el) => onDrilldown("cast", actor.name, el)}
              />
            ))}
          </div>
        )}
      </div>

      {dashboard.top_rewatched.length > 0 && (
        <div className="card">
          <h2 className="card-title">Most-Rewatched Films</h2>
          <div className="calibration-grid">
            {dashboard.top_rewatched.map((m) => (
              <PosterCalloutButton
                key={m.movie_id}
                posterUrl={m.poster_url}
                posterTitle={m.title}
                title={m.title}
                meta={`${m.watches} watches · ${m.average_rating.toFixed(1)} ★`}
                ariaLabel={`Inspect rewatched film ${m.title}`}
                onClick={(el) => onInspectMovie(m.movie_id, el)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
