import type { AnalyticsDashboardResponse, DrilldownKind } from "../../api/client";
import { PosterCalloutButton } from "./AnalyticsPrimitives";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie?: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
};

export function AnalyticsRecommendationsCard({ dashboard, onDrilldown }: Props) {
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
        <div className="calibration-grid" style={{ marginTop: 12 }}>
          {(rec.recommenders ?? []).map((person) => (
            <PosterCalloutButton
              key={person.name}
              posterUrl={person.top_movie?.poster_url}
              posterTitle={person.top_movie?.title ?? person.name}
              title={person.name}
              meta={`${person.watched_count}/${person.total_recommended} watched (${person.hit_rate_pct}%)${
                person.watched_avg_rating != null
                  ? ` · ${person.watched_avg_rating.toFixed(2)} ★`
                  : ""
              }`}
              subMeta={person.top_movie ? `Top pick: ${person.top_movie.title}` : undefined}
              ariaLabel={`Inspect recommendations from ${person.name}`}
              onClick={(el) => onDrilldown("recommender", person.name, el)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
