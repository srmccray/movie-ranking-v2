import type { AnalyticsDashboardResponse } from "../api/client";

type Props = {
  dashboard: AnalyticsDashboardResponse;
};

export function AnalyticsRhythmAndBellCurve({ dashboard }: Props) {
  const maxMonth = Math.max(1, ...dashboard.monthly_pace.map((m) => m.watches));
  const maxWeekday = Math.max(1, ...dashboard.weekday_cadence.map((w) => w.watches));
  const maxRating = Math.max(1, ...dashboard.rating_distribution.map((r) => r.count));
  const cal = dashboard.critic_calibration;

  const calLabel =
    cal.mean_delta === null
      ? null
      : cal.mean_delta > 0
        ? `+${cal.mean_delta.toFixed(2)} ★ vs TMDB`
        : cal.mean_delta < 0
          ? `${cal.mean_delta.toFixed(2)} ★ vs TMDB`
          : "Aligned with TMDB";

  return (
    <div className="bento-rhythm-stack">
      <div className="card">
        <div className="bento-card-head">
          <h2 className="card-title">Rating Bell Curve</h2>
          <div className="header-actions">
            {dashboard.hero.rating_mode !== null && (
              <span className="badge">Mode: {dashboard.hero.rating_mode} ★</span>
            )}
            {calLabel && <span className="badge">{calLabel}</span>}
          </div>
        </div>
        <div className="bell-curve-grid" role="list" aria-label="Rating distribution 1 to 5 stars">
          {dashboard.rating_distribution.map((b) => {
            const pct = Math.round((b.count / maxRating) * 100);
            const isMode = dashboard.hero.rating_mode === b.rating && b.count > 0;
            return (
              <div key={b.rating} role="listitem" className="bell-col">
                <span className="bell-count">{b.count}</span>
                <div className="bell-track">
                  <div
                    className={`bell-fill ${isMode ? "is-mode" : ""}`}
                    style={{ height: `${b.count > 0 ? Math.max(10, pct) : 0}%` }}
                  />
                </div>
                <span className="bell-label">{b.rating} ★</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">12-Month Viewing Pace</h2>
        <div className="pace-grid" role="list" aria-label="Monthly viewing pace">
          {dashboard.monthly_pace.map((m) => {
            const pct = Math.round((m.watches / maxMonth) * 100);
            return (
              <div key={m.month_key} role="listitem" className="pace-col">
                <span className="pace-count">{m.watches > 0 ? m.watches : ""}</span>
                <div className="pace-track">
                  <div
                    className="pace-fill"
                    style={{ height: `${m.watches > 0 ? Math.max(12, pct) : 0}%` }}
                  />
                </div>
                <span className="pace-label">{m.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Weekday Cadence</h2>
        <div className="weekday-bars">
          {dashboard.weekday_cadence.map((w) => (
            <div key={w.weekday_index} className="bar-row">
              <span className="weekday-name">{w.label}</span>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${Math.round((w.watches / maxWeekday) * 100)}%` }}
                />
              </div>
              <span className="weekday-count">{w.watches}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
