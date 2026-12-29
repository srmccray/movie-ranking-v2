import type { AnalyticsDashboardResponse, DrilldownKind } from "../../api/client";

type AnimatedHero = {
  total_watches: number;
  total_hours: number;
  average_rating: number;
  rewatch_rate: number;
  longest_streak_days: number;
  favorites_count: number;
};

type Props = {
  hero: AnalyticsDashboardResponse["hero"];
  animatedHero: AnimatedHero;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement) => void;
};

export function AnalyticsHeroKpiGrid({ hero, animatedHero, onDrilldown }: Props) {
  const empty = hero.total_watches === 0;
  return (
    <div className="analytics-kpi-grid" aria-label="Key viewing metrics">
      <button
        type="button"
        className="card analytics-kpi-card is-interactive"
        style={{ "--stagger-idx": 0 } as React.CSSProperties}
        disabled={empty}
        aria-label={`Inspect Watches log (${hero.total_watches} watches)`}
        onClick={(e) => onDrilldown("kpi", "watches", e.currentTarget)}
      >
        <span className="muted">Watches</span>
        <strong className="analytics-kpi-value">{Math.round(animatedHero.total_watches)}</strong>
        <span className="muted">{hero.unique_movies} unique films</span>
      </button>
      <button
        type="button"
        className="card analytics-kpi-card is-interactive"
        style={{ "--stagger-idx": 1 } as React.CSSProperties}
        disabled={empty}
        aria-label={`Inspect Watch Time breakdown (${hero.total_hours.toFixed(1)} hours)`}
        onClick={(e) => onDrilldown("kpi", "watch_time", e.currentTarget)}
      >
        <span className="muted">Watch Time</span>
        <strong className="analytics-kpi-value">{animatedHero.total_hours.toFixed(1)}h</strong>
        <span className="muted">{hero.average_runtime_minutes}m avg runtime</span>
      </button>
      <button
        type="button"
        className="card analytics-kpi-card is-interactive"
        style={{ "--stagger-idx": 2 } as React.CSSProperties}
        disabled={empty}
        aria-label={`Inspect Avg Rating leaderboard (${hero.average_rating.toFixed(2)} stars)`}
        onClick={(e) => onDrilldown("kpi", "avg_rating", e.currentTarget)}
      >
        <span className="muted">Avg Rating</span>
        <strong className="analytics-kpi-value">{animatedHero.average_rating.toFixed(2)} ★</strong>
        <span className="muted">
          {hero.rating_mode !== null ? `Mode: ${hero.rating_mode} ★` : "No ratings yet"}
        </span>
      </button>
      <button
        type="button"
        className="card analytics-kpi-card is-interactive"
        style={{ "--stagger-idx": 3 } as React.CSSProperties}
        disabled={empty}
        aria-label={`Inspect Rewatch Rate breakdown (${hero.total_rewatches} rewatches)`}
        onClick={(e) => onDrilldown("kpi", "rewatches", e.currentTarget)}
      >
        <span className="muted">Rewatch Rate</span>
        <strong className="analytics-kpi-value">{animatedHero.rewatch_rate.toFixed(1)}%</strong>
        <span className="muted">{hero.total_rewatches} rewatches</span>
      </button>
      <button
        type="button"
        className="card analytics-kpi-card is-interactive"
        style={{ "--stagger-idx": 4 } as React.CSSProperties}
        disabled={empty}
        aria-label={`Inspect Best Streak window (${hero.longest_streak_days} days)`}
        onClick={(e) => onDrilldown("kpi", "streak", e.currentTarget)}
      >
        <span className="muted">Best Streak</span>
        <strong className="analytics-kpi-value">{Math.round(animatedHero.longest_streak_days)}d</strong>
        <span className="muted">{hero.current_streak_days}d current</span>
      </button>
      <button
        type="button"
        className="card analytics-kpi-card is-interactive"
        style={{ "--stagger-idx": 5 } as React.CSSProperties}
        disabled={empty}
        aria-label={`Inspect Favorites (${hero.favorites_count} loved films)`}
        onClick={(e) => onDrilldown("kpi", "favorites", e.currentTarget)}
      >
        <span className="muted">Favorites</span>
        <strong className="analytics-kpi-value">{Math.round(animatedHero.favorites_count)}</strong>
        <span className="muted">Loved films</span>
      </button>
    </div>
  );
}
