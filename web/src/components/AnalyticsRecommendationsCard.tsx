import type { AnalyticsDashboardResponse, DrilldownKind } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
};

export function AnalyticsRecommendationsCard({
  dashboard,
  onInspectMovie,
  onDrilldown,
}: Props) {
  const rec = dashboard.recommendations;
  if (!rec || rec.total_recommended === 0) {
    return null;
  }

  return (
    <section className="card analytics-card" aria-label="Recommendations and top recommenders">
      <div className="analytics-card-head">
        <div>
          <h3 className="analytics-card-title">Recommendations &amp; Top Recommenders</h3>
          <p className="muted analytics-card-subtitle">
            {rec.total_recommended} saved · {rec.watched_count} watched ({rec.watched_pct}%)
            {rec.watched_avg_rating != null ? ` · Avg ${rec.watched_avg_rating.toFixed(2)} ★` : ""}
          </p>
        </div>
      </div>

      <div className="header-actions" style={{ marginBottom: 10 }}>
        <button
          type="button"
          className="btn btn-chip"
          onClick={(e) => onDrilldown("recommendation", "__watched__", e.currentTarget)}
        >
          Watched: {rec.watched_count} ({rec.watched_pct}%)
        </button>
        <button
          type="button"
          className="btn btn-chip"
          onClick={(e) => onDrilldown("recommendation", "__unwatched__", e.currentTarget)}
        >
          Unwatched: {rec.unwatched_count} ({rec.unwatched_pct}%)
        </button>
      </div>

      <div
        className="calibration-split-bar"
        role="img"
        aria-label={`Recommendations split: ${rec.watched_pct}% watched, ${rec.unwatched_pct}% unwatched`}
      >
        {rec.watched_pct > 0 && (
          <div className="calibration-bar-higher" style={{ width: `${rec.watched_pct}%` }} />
        )}
        {rec.unwatched_pct > 0 && (
          <div className="calibration-bar-aligned" style={{ width: `${rec.unwatched_pct}%` }} />
        )}
      </div>

      {(rec.recommenders?.length ?? 0) > 0 && (
        <div className="people-leader-list" style={{ marginTop: 12 }}>
          {(rec.recommenders ?? []).map((person) => (
            <div key={person.name} className="poster-callout-row">
              {person.top_movie && (
                <button
                  type="button"
                  className="poster-callout-thumb-btn"
                  aria-label={`Inspect ${person.top_movie.title}`}
                  onClick={(e) => onInspectMovie(person.top_movie!.movie_id, e.currentTarget)}
                >
                  <PosterArtwork
                    posterUrl={person.top_movie.poster_url}
                    title={person.top_movie.title}
                    size="sm"
                  />
                </button>
              )}
              <button
                type="button"
                className="poster-callout-body"
                aria-label={`Inspect recommendations from ${person.name}`}
                onClick={(e) => onDrilldown("recommender", person.name, e.currentTarget)}
              >
                <div className="poster-callout-title">{person.name}</div>
                <div className="muted poster-callout-meta">
                  {person.watched_count}/{person.total_recommended} watched ({person.hit_rate_pct}%)
                  {person.watched_avg_rating != null
                    ? ` · ${person.watched_avg_rating.toFixed(2)} ★`
                    : ""}
                </div>
                {person.top_movie && (
                  <div className="muted poster-callout-meta">
                    Top pick: {person.top_movie.title}
                  </div>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
