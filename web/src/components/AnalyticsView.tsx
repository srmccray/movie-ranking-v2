import { useEffect, useMemo, useState } from "react";
import {
  api,
  type AnalyticsDashboardResponse,
  type AnalyticsDrilldownResponse,
  type AnalyticsScope,
  type DrilldownKind,
  type WatchFilters,
  type WatchlistFilters,
} from "../api/client";
import { useAnimatedNumbers } from "../hooks/useAnimatedNumbers";
import { useMovieDetailInspector } from "../hooks/useMovieDetailInspector";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { AnalyticsCompanionsAndScale } from "./AnalyticsCompanionsAndScale";
import { AnalyticsCraftAndPlatformsCards } from "./AnalyticsCraftAndPlatformsCards";
import { AnalyticsDeepDiveCards } from "./AnalyticsDeepDiveCards";
import { AnalyticsDrilldownDrawer } from "./AnalyticsDrilldownDrawer";
import { AnalyticsHeroKpiGrid } from "./AnalyticsHeroKpiGrid";
import { AnalyticsPeopleCards } from "./AnalyticsPeopleCards";
import { AnalyticsRecommendationsCard } from "./AnalyticsRecommendationsCard";
import { AnalyticsRhythmAndBellCurve } from "./AnalyticsRhythmAndBellCurve";
import { GenreRadarChart } from "./GenreRadarChart";
import { LoadingSpinner } from "./LoadingSpinner";
import { MovieDetailDrawer } from "./MovieDetailDrawer";

type Props = {
  onOpenInMovies?: (kind: DrilldownKind, value: string) => void;
  onOpenMoviesFilters?: (filters: WatchFilters) => void;
  onOpenInWatchlist?: (filters: WatchlistFilters) => void;
};

type ScopeQuery = {
  scope: AnalyticsScope;
  year?: number;
};

export function AnalyticsView({
  onOpenInMovies,
  onOpenMoviesFilters,
  onOpenInWatchlist,
}: Props) {
  const [query, setQuery] = useState<ScopeQuery>({ scope: "all" });
  const [dashboard, setDashboard] = useState<AnalyticsDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drilldownOpen, setDrilldownOpen] = useState(false);
  const [drilldownData, setDrilldownData] = useState<AnalyticsDrilldownResponse | null>(null);
  const [drilldownLoading, setDrilldownLoading] = useState(false);
  const [drilldownError, setDrilldownError] = useState<string | null>(null);
  const [drilldownReturnEl, setDrilldownReturnEl] = useState<HTMLElement | null>(null);
  const [reloadSeq, setReloadSeq] = useState(0);
  const movieInspector = useMovieDetailInspector();

  function inspectMovie(movieId: string, triggerEl: HTMLElement | null) {
    setDrilldownOpen(false);
    void movieInspector.inspectMovie(movieId, triggerEl);
  }

  async function openDrilldown(
    kind: DrilldownKind,
    value: string,
    triggerEl: HTMLElement | null,
  ) {
    movieInspector.closeInspector();
    setDrilldownReturnEl(triggerEl);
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
  }, [query, reloadSeq]);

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

      <AnalyticsHeroKpiGrid
        hero={hero}
        animatedHero={animatedHero}
        onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
      />

      <ActivityHeatmap
        activity={dashboard.activity_days}
        startDate={dashboard.activity_start_date}
        endDate={dashboard.activity_end_date}
        scope={dashboard.scope}
        selectedYear={dashboard.selected_year}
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
          <AnalyticsCraftAndPlatformsCards
            section="left"
            dashboard={dashboard}
            onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
          />
          <AnalyticsPeopleCards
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
          <AnalyticsCraftAndPlatformsCards
            section="right"
            dashboard={dashboard}
            onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
          />
          <AnalyticsCompanionsAndScale
            dashboard={dashboard}
            onInspectMovie={inspectMovie}
            onDrilldown={(kind, value, el) => void openDrilldown(kind, value, el)}
          />
          <AnalyticsRecommendationsCard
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
        returnFocusTo={drilldownReturnEl}
        onOpenInMovies={onOpenInMovies}
        onOpenInWatchlist={onOpenInWatchlist}
        onLibraryMutated={() => setReloadSeq((prev) => prev + 1)}
        onClose={() => setDrilldownOpen(false)}
      />

      <MovieDetailDrawer
        open={movieInspector.open}
        detail={movieInspector.detail}
        loading={movieInspector.loading}
        error={movieInspector.error}
        returnFocusTo={movieInspector.triggerEl}
        onRefreshMovie={movieInspector.refreshMovie}
        onLibraryMutated={() => setReloadSeq((prev) => prev + 1)}
        onFilterLink={(link) => {
          if (link.target === "movies") {
            onOpenMoviesFilters?.(link.filters);
          } else {
            onOpenInWatchlist?.(link.filters);
          }
        }}
        onClose={movieInspector.closeInspector}
      />
    </section>
  );
}
