import { useMemo } from "react";
import type { AnalyticsDashboardResponse, DrilldownKind } from "../api/client";
import { useAnimatedNumberArray } from "../hooks/useAnimatedNumbers";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
};

export type BellCurvePoint = {
  rating: number;
  count: number;
  heightPct: number;
  x: number;
  y: number;
};

export type BellCurveGeometry = {
  maxCount: number;
  points: BellCurvePoint[];
  linePath: string;
  areaPath: string;
};

export function buildBellCurveGeometry(
  buckets: ReadonlyArray<{ rating: number; count: number }>,
): BellCurveGeometry {
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));
  const points: BellCurvePoint[] = buckets.map((b, idx) => {
    const heightPct = b.count > 0 ? Math.max(12, Math.round((b.count / maxCount) * 100)) : 0;
    const x = idx * 100 + 50;
    const y = Number((100 - heightPct).toFixed(2));
    return {
      rating: b.rating,
      count: b.count,
      heightPct,
      x,
      y,
    };
  });

  if (points.length === 0) {
    return { maxCount, points, linePath: "", areaPath: "" };
  }

  const first = points[0];
  const last = points[points.length - 1];
  let linePath = `M 0,100 C 25,100 25,${first.y} ${first.x},${first.y}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const cp1x = prev.x + 50;
    const cp2x = curr.x - 50;
    linePath += ` C ${cp1x},${prev.y} ${cp2x},${curr.y} ${curr.x},${curr.y}`;
  }
  linePath += ` C 475,${last.y} 475,100 500,100`;
  const areaPath = `${linePath} L 500,100 L 0,100 Z`;
  return { maxCount, points, linePath, areaPath };
}

export function buildBellCurvePaths(
  points: ReadonlyArray<{ x: number; y: number }>,
): { linePath: string; areaPath: string } {
  if (points.length === 0) {
    return { linePath: "", areaPath: "" };
  }

  const first = points[0];
  const last = points[points.length - 1];
  let linePath = `M 0,100 C 25,100 25,${first.y.toFixed(2)} ${first.x},${first.y.toFixed(2)}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const cp1x = prev.x + 50;
    const cp2x = curr.x - 50;
    linePath += ` C ${cp1x},${prev.y.toFixed(2)} ${cp2x},${curr.y.toFixed(2)} ${curr.x},${curr.y.toFixed(2)}`;
  }
  linePath += ` C 475,${last.y.toFixed(2)} 475,100 500,100`;
  const areaPath = `${linePath} L 500,100 L 0,100 Z`;
  return { linePath, areaPath };
}

export function AnalyticsRhythmAndBellCurve({ dashboard, onDrilldown }: Props) {
  const maxMonth = Math.max(1, ...dashboard.monthly_pace.map((m) => m.watches));
  const maxWeekday = Math.max(1, ...dashboard.weekday_cadence.map((w) => w.watches));
  const bellGeo = useMemo(
    () => buildBellCurveGeometry(dashboard.rating_distribution),
    [dashboard.rating_distribution],
  );
  const targetYs = useMemo(() => bellGeo.points.map((pt) => pt.y), [bellGeo.points]);
  const animatedYs = useAnimatedNumberArray(targetYs, 540);
  const animatedPaths = useMemo(
    () =>
      buildBellCurvePaths(
        bellGeo.points.map((pt, idx) => ({ x: pt.x, y: animatedYs[idx] ?? pt.y })),
      ),
    [bellGeo.points, animatedYs],
  );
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
        <div className="bell-curve-stage">
          <div className="bell-counts-row" aria-hidden="true">
            {bellGeo.points.map((pt) => (
              <span key={pt.rating} className="bell-count">
                {pt.count}
              </span>
            ))}
          </div>
          <div className="bell-plot-stage">
            {bellGeo.linePath && (
              <svg
                className="bell-curve-svg"
                viewBox="0 0 500 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path className="bell-curve-area" d={animatedPaths.areaPath} />
                <path className="bell-curve-halo" pathLength={1} d={animatedPaths.linePath} />
                <path className="bell-curve-line" pathLength={1} d={animatedPaths.linePath} />
              </svg>
            )}
            <div className="bell-curve-grid" role="list" aria-label="Rating distribution 1 to 5 stars">
              {bellGeo.points.map((pt) => {
                const isMode = dashboard.hero.rating_mode === pt.rating && pt.count > 0;
                const fillEl = (
                  <div
                    className={`bell-fill ${isMode ? "is-mode" : ""} ${pt.count === 0 ? "is-zero" : ""}`}
                    data-rating={pt.rating}
                    style={{ height: `${pt.heightPct}%` }}
                  >
                    {pt.count > 0 && <span className="bell-peak-dot" aria-hidden="true" />}
                  </div>
                );
                return (
                  <div
                    key={pt.rating}
                    role="listitem"
                    aria-label={`${pt.rating} stars: ${pt.count}`}
                    className="bell-bar-zone"
                  >
                    {pt.count > 0 ? (
                      <button
                        type="button"
                        className="bell-bar-btn"
                        aria-label={`Inspect ${pt.rating} star watches (${pt.count})`}
                        onClick={(e) => onDrilldown("rating", String(pt.rating), e.currentTarget)}
                      >
                        {fillEl}
                      </button>
                    ) : (
                      fillEl
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="bell-labels-row" aria-hidden="true">
            {bellGeo.points.map((pt) => (
              <span key={pt.rating} className="bell-label">
                {pt.rating} ★
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">12-Month Viewing Pace</h2>
        <div className="pace-grid" role="list" aria-label="Monthly viewing pace">
          {dashboard.monthly_pace.map((m) => {
            const pct = Math.round((m.watches / maxMonth) * 100);
            const inner = (
              <>
                <span className="pace-count">{m.watches > 0 ? m.watches : ""}</span>
                <div className="pace-track">
                  <div
                    className="pace-fill"
                    style={{ height: `${m.watches > 0 ? Math.max(12, pct) : 0}%` }}
                  />
                </div>
                <span className="pace-label">{m.label}</span>
              </>
            );
            return (
              <div key={m.month_key} role="listitem" className="pace-col">
                {m.watches > 0 ? (
                  <button
                    type="button"
                    className="pace-col-btn"
                    aria-label={`Inspect ${m.label} watches (${m.watches})`}
                    onClick={(e) => onDrilldown("month", m.month_key, e.currentTarget)}
                  >
                    {inner}
                  </button>
                ) : (
                  inner
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Weekday Cadence</h2>
        <div className="weekday-bars">
          {dashboard.weekday_cadence.map((w) => {
            const barContent = (
              <>
                <span className="weekday-name">{w.label}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.round((w.watches / maxWeekday) * 100)}%` }}
                  />
                </div>
                <span className="weekday-count">{w.watches}</span>
              </>
            );
            return w.watches > 0 ? (
              <button
                key={w.weekday_index}
                type="button"
                className="bar-row bar-row-btn"
                aria-label={`Inspect ${w.label} watches (${w.watches})`}
                onClick={(e) => onDrilldown("weekday", String(w.weekday_index), e.currentTarget)}
              >
                {barContent}
              </button>
            ) : (
              <div key={w.weekday_index} className="bar-row">
                {barContent}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
