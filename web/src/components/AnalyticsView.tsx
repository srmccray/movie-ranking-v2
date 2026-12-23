import { useEffect, useMemo, useState } from "react";
import {
  api,
  type AnalyticsDashboardResponse,
  type AnalyticsDrilldownResponse,
  type AnalyticsScope,
  type DrilldownKind,
  type MovieDetailResponse,
} from "../api/client";
import { useAnimatedNumbers } from "../hooks/useAnimatedNumbers";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { AnalyticsCompanionsAndScale } from "./AnalyticsCompanionsAndScale";
import { AnalyticsDeepDiveCards } from "./AnalyticsDeepDiveCards";
import { AnalyticsDrilldownDrawer } from "./AnalyticsDrilldownDrawer";
import { AnalyticsPeopleCards } from "./AnalyticsPeopleCards";
import { AnalyticsRhythmAndBellCurve } from "./AnalyticsRhythmAndBellCurve";
import { GenreRadarChart } from "./GenreRadarChart";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieDetailDrawer } from "./MovieDetailDrawer";

type Props = {
  onOpenInMovies?: (kind: DrilldownKind, value: string) => void;
};

type ScopeQuery = {
  scope: AnalyticsScope;
  year?: number;
};

export function AnalyticsView({ onOpenInMovies }: Props) {
  const [query, setQuery] = useState<ScopeQuery>({ scope: "all" });
  const [dashboard, setDashboard] = useState<AnalyticsDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detail, setDetail] = useState<MovieDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [drilldownOpen, setDrilldownOpen] = useState(false);
  const [drilldownData, setDrilldownData] = useState<AnalyticsDrilldownResponse | null>(null);
  const [drilldownLoading, setDrilldownLoading] = useState(false);
  const [drilldownError, setDrilldownError] = useState<string | null>(null);
  const [returnFocusEl, setReturnFocusEl] = useState<HTMLElement | null>(null);

  async function inspectMovie(movieId: string, triggerEl: HTMLElement | null) {
    setDrilldownOpen(false);
    setReturnFocusEl(triggerEl);
    setDrawerOpen(true);
    setDetail(null);
    setDetailLoading(true);
    setDetailError(null);
    try {
      const data = await api.getMovieDetail(movieId);
      setDetail(data);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Failed to load movie details");
    } finally {
      setDetailLoading(false);
    }
  }

  async function openDrilldown(
    kind: DrilldownKind,
    value: string,
    triggerEl: HTMLElement | null,
  ) {
    setDrawerOpen(false);
    setReturnFocusEl(triggerEl);
    setDrilldownOpen(true);
    setDrilldownData(null);
    setDrilldownLoading(true);
    setDrilldownError(null);
    try {
      const data = await api.getAnalyticsDrilldown({
        kind,
        value,
        scope: query.scope,
        year: query.year,
      });
      setDrilldownData(data);
    } catch (err) {
      setDrilldownError(err instanceof Error ? err.message : "Failed to load breakdown");
    } finally {
      setDrilldownLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getAnalyticsDashboard(query)
      .then((data) => {
        if (!active) return;
        setDashboard(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load analytics");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const heroTargets = useMemo(
    () => ({
      total_watches: dashboard?.hero.total_watches ?? 0,
      total_hours: dashboard?.hero.total_hours ?? 0,
      average_rating: dashboard?.hero.average_rating ?? 0,
      rewatch_rate: dashboard?.hero.rewatch_rate ?? 0,
      longest_streak_days: dashboard?.hero.longest_streak_days ?? 0,
      favorites_count: dashboard?.hero.favorites_count ?? 0,
    }),
    [dashboard],
  );
  const animatedHero = useAnimatedNumbers(heroTargets, 450);

  if (error) return <div className="error-banner" role="alert">{error}</div>;
  if (loading && !dashboard) {
    return (
      <div className="card loading-state-card" aria-busy="true" aria-label="Loading analytics">
        <LoadingSpinner size="md" label="Loading your viewing analytics..." />
      </div>
    );
  }
  if (!dashboard) return null;

  const { hero } = dashboard;

  return (
    <section aria-label="Viewing analytics" className="analytics-bento-stack">
      <div className="analytics-scope-bar">
        <div className="header-actions">
          <h2 className="section-title">Viewing Analytics</h2>
          {loading && <LoadingSpinner size="sm" label="Updating..." inline />}
        </div>
        <div className="header-actions" role="group" aria-label="Analytics time scope">
          <button
            type="button"
            className={`btn btn-chip ${dashboard.scope === "all" ? "btn-active" : ""}`}
            aria-pressed={dashboard.scope === "all"}
            onClick={() => setQuery({ scope: "all" })}
          >
            All-Time
          </button>
          <button
            type="button"
            className={`btn btn-chip ${dashboard.scope === "rolling_12m" ? "btn-active" : ""}`}
            aria-pressed={dashboard.scope === "rolling_12m"}
            onClick={() => setQuery({ scope: "rolling_12m" })}
          >
            Last 12 Months
          </button>
          {dashboard.available_years.map((yr) => {
            const active = dashboard.scope === "year" && dashboard.selected_year === yr;
            return (
              <button
                key={yr}
                type="button"
                className={`btn btn-chip ${active ? "btn-active" : ""}`}
                aria-pressed={active}
                onClick={() => setQuery({ scope: "year", year: yr })}
              >
                {yr}
              </button>
            );
          })}
        </div>
      </div>

      <div className="analytics-kpi-grid" aria-label="Key viewing metrics">
        <div className="card analytics-kpi-card" style={{ "--stagger-idx": 0 } as React.CSSProperties}>
          <span className="muted">Watches</span>
          <strong className="analytics-kpi-value">{Math.round(animatedHero.total_watches)}</strong>
          <span className="muted">{hero.unique_movies} unique films</span>
        </div>
        <div className="card analytics-kpi-card" style={{ "--stagger-idx": 1 } as React.CSSProperties}>
          <span className="muted">Watch Time</span>
          <strong className="analytics-kpi-value">{animatedHero.total_hours.toFixed(1)}h</strong>
          <span className="muted">{hero.average_runtime_minutes}m avg runtime</span>
        </div>
        <div className="card analytics-kpi-card" style={{ "--stagger-idx": 2 } as React.CSSProperties}>
          <span className="muted">Avg Rating</span>
          <strong className="analytics-kpi-value">{animatedHero.average_rating.toFixed(2)} ★</strong>
          <span className="muted">
            {hero.rating_mode !== null ? `Mode: ${hero.rating_mode} ★` : "No ratings yet"}
          </span>
        </div>
        <div className="card analytics-kpi-card" style={{ "--stagger-idx": 3 } as React.CSSProperties}>
          <span className="muted">Rewatch Rate</span>
          <strong className="analytics-kpi-value">{animatedHero.rewatch_rate.toFixed(1)}%</strong>
          <span className="muted">{hero.total_rewatches} rewatches</span>
        </div>
        <div className="card analytics-kpi-card" style={{ "--stagger-idx": 4 } as React.CSSProperties}>
          <span className="muted">Best Streak</span>
          <strong className="analytics-kpi-value">{Math.round(animatedHero.longest_streak_days)}d</strong>
          <span className="muted">{hero.current_streak_days}d current</span>
        </div>
        <div className="card analytics-kpi-card" style={{ "--stagger-idx": 5 } as React.CSSProperties}>
          <span className="muted">Favorites</span>
          <strong className="analytics-kpi-value">{Math.round(animatedHero.favorites_count)}</strong>
          <span className="muted">Loved films</span>
        </div>
      </div>

      <ActivityHeatmap
        activity={dashboard.activity_days}
        startDate={dashboard.activity_start_date}
        endDate={dashboard.activity_end_date}
        onSelectDay={(dateStr, el) => void openDrilldown("day", dateStr, el)}
      />

      <div className="analytics-bento-columns">
        <div className="analytics-bento-col">
          <GenreRadarChart
            genres={dashboard.genres}
            totalWatches={hero.total_watches}
            onSelectGenre={(genreId, triggerEl) =>
              void openDrilldown("genre", String(genreId), triggerEl)
            }
          />
          <AnalyticsDeepDiveCards
            section="left"
            dashboard={dashboard}
            onInspectMovie={inspectMovie}
            onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
          />
          <AnalyticsPeopleCards
            stacked
            dashboard={dashboard}
            onInspectMovie={inspectMovie}
            onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
          />
        </div>
        <div className="analytics-bento-col">
          <AnalyticsRhythmAndBellCurve
            dashboard={dashboard}
            onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
          />
          <AnalyticsDeepDiveCards
            section="right"
            dashboard={dashboard}
            onInspectMovie={inspectMovie}
            onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
          />
          <AnalyticsCompanionsAndScale
            dashboard={dashboard}
            onInspectMovie={inspectMovie}
            onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
          />
        </div>
      </div>

      <AnalyticsDrilldownDrawer
        open={drilldownOpen}
        drilldown={drilldownData}
        loading={drilldownLoading}
        error={drilldownError}
        returnFocusTo={returnFocusEl}
        onOpenInMovies={onOpenInMovies}
        onClose={() => setDrilldownOpen(false)}
      />

      <MovieDetailDrawer
        open={drawerOpen}
        detail={detail}
        loading={detailLoading}
        error={detailError}
        returnFocusTo={returnFocusEl}
        onClose={() => setDrawerOpen(false)}
      />
    </section>
  );
}
