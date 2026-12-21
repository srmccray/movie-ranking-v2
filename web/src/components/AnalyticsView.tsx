import { useEffect, useState } from "react";
import {
  api,
  type ActivityResponse,
  type GenreResponse,
  type RatingDistributionResponse,
  type StatsResponse,
} from "../api/client";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { GenreRadarChart } from "./GenreRadarChart";
import { LoadingSpinner } from "./LoadingSpinner";

export function AnalyticsView() {
  const [activity, setActivity] = useState<ActivityResponse | null>(null);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [genres, setGenres] = useState<GenreResponse | null>(null);
  const [ratings, setRatings] = useState<RatingDistributionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.getActivity(), api.getStats(), api.getGenres(), api.getRatings()])
      .then(([a, s, g, r]) => {
        if (!active) return;
        setActivity(a);
        setStats(s);
        setGenres(g);
        setRatings(r);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load analytics");
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) return <div className="error-banner" role="alert">{error}</div>;
  if (!activity || !stats || !genres || !ratings) {
    return (
      <div className="loading-stack" aria-busy="true" aria-label="Loading analytics">
        <div className="card">
          <LoadingSpinner size="md" label="Loading your viewing analytics..." />
        </div>
        <div className="card-grid">
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      </div>
    );
  }

  const maxRatingCount = Math.max(1, ...ratings.distribution.map((b) => b.count));

  return (
    <section aria-label="Viewing analytics" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ActivityHeatmap
        activity={activity.activity}
        startDate={activity.start_date}
        endDate={activity.end_date}
      />

      <div className="card-grid">
        <div className="card">
          <span className="muted">Unique Movies</span>
          <strong style={{ fontSize: "1.6rem" }}>{stats.unique_movies}</strong>
        </div>
        <div className="card">
          <span className="muted">Total Watches</span>
          <strong style={{ fontSize: "1.6rem" }}>{stats.total_watches}</strong>
        </div>
        <div className="card">
          <span className="muted">Rewatches</span>
          <strong style={{ fontSize: "1.6rem" }}>{stats.total_rewatches}</strong>
        </div>
        <div className="card">
          <span className="muted">Average Rating</span>
          <strong style={{ fontSize: "1.6rem" }}>{stats.average_rating.toFixed(2)}</strong>
        </div>
      </div>

      <GenreRadarChart genres={genres.genres} totalWatches={stats.total_watches} />

      <div className="card">
        <h2 className="card-title">Rating Distribution</h2>
        {ratings.distribution.map((b) => (
          <div key={b.rating} className="bar-row">
            <span style={{ width: 48 }}>{b.rating} ★</span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(b.count / maxRatingCount) * 100}%` }} />
            </div>
            <span style={{ width: 32, textAlign: "right" }}>{b.count}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="card-title">Top Genres</h2>
        {genres.genres.length === 0 ? (
          <p className="muted">No genre activity recorded yet.</p>
        ) : (
          genres.genres.map((g) => (
            <div key={g.genre_id} className="top-header" style={{ borderBottom: "none", paddingBottom: 4 }}>
              <span>{g.genre_name}</span>
              <span className="muted">
                {g.watch_count} watches · avg {g.average_rating.toFixed(1)}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
