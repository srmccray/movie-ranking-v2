import { useId, useMemo, useState } from "react";
import {
  RADAR_CENTER,
  RADAR_RADIUS,
  RADAR_SIZE,
  buildRadarAxes,
  createDataPolygon,
  createGridPolygon,
  getMetricMax,
  getMetricValue,
  polarToCartesian,
  type GenreDatum,
  type RadarMetric,
} from "../utils/genreRadar";

type Props = {
  genres: GenreDatum[];
  totalWatches: number;
  onSelectGenre?: (genreId: number) => void;
};

export function GenreRadarChart({ genres, totalWatches, onSelectGenre }: Props) {
  const [metric, setMetric] = useState<RadarMetric>("count");
  const titleId = useId();
  const descId = useId();

  const axes = useMemo(() => buildRadarAxes(genres), [genres]);
  const maxVal = useMemo(() => getMetricMax(axes, metric), [axes, metric]);
  const dataPoints = useMemo(() => createDataPolygon(axes, metric), [axes, metric]);

  const sides = axes.length;
  const angleStep = 360 / sides;
  const metricLabel = metric === "count" ? "Watch Count" : "Average Rating";

  return (
    <section className="card genre-radar-card" aria-labelledby={titleId}>
      <div className="genre-radar-header">
        <div>
          <h2 id={titleId} className="card-title">
            Genre Breakdown
          </h2>
          <span className="muted">
            {totalWatches} watch{totalWatches === 1 ? "" : "es"} · {metricLabel}
          </span>
        </div>

        <div className="genre-radar-toggle" role="group" aria-label="Genre radar metric">
          <button
            type="button"
            className={`btn ${metric === "count" ? "btn-active" : ""}`}
            aria-pressed={metric === "count"}
            onClick={() => setMetric("count")}
          >
            Watch Count
          </button>
          <button
            type="button"
            className={`btn ${metric === "rating" ? "btn-active" : ""}`}
            aria-pressed={metric === "rating"}
            onClick={() => setMetric("rating")}
          >
            Average Rating
          </button>
        </div>
      </div>

      <div className="genre-radar-wrap">
        <svg
          viewBox={`0 0 ${RADAR_SIZE} ${RADAR_SIZE}`}
          className="genre-radar-svg"
          role="img"
          aria-labelledby={titleId}
          aria-describedby={descId}
        >
          {[1, 2, 3].map((level) => (
            <polygon
              key={level}
              points={createGridPolygon(level, 3, sides)}
              className="genre-radar-grid"
            />
          ))}

          {axes.map((axis, idx) => {
            const { x, y } = polarToCartesian(idx * angleStep, RADAR_RADIUS);
            return (
              <line
                key={axis.genre_id}
                x1={RADAR_CENTER}
                y1={RADAR_CENTER}
                x2={x}
                y2={y}
                className="genre-radar-axis"
              />
            );
          })}

          <polygon points={dataPoints} className="genre-radar-data" />

          {axes.map((axis, idx) => {
            const val = getMetricValue(axis, metric);
            const r = (Math.max(0, Math.min(val, maxVal)) / maxVal) * RADAR_RADIUS;
            const { x, y } = polarToCartesian(idx * angleStep, r);
            return (
              <circle key={axis.genre_id} cx={x} cy={y} r={4} className="genre-radar-point">
                <title>
                  {axis.genre_name}:{" "}
                  {metric === "count" ? `${axis.watch_count} watches` : `${axis.average_rating.toFixed(1)} ★`}
                </title>
              </circle>
            );
          })}
        </svg>

        <div className="genre-radar-labels" aria-hidden="true">
          {axes.map((axis, idx) => {
            const { x, y } = polarToCartesian(idx * angleStep, RADAR_RADIUS + 34);
            const val = getMetricValue(axis, metric);
            const formatted =
              val > 0 ? (metric === "count" ? String(val) : `${val.toFixed(1)}★`) : "0";
            return (
              <div
                key={axis.genre_id}
                className={`genre-radar-label ${axis.watch_count === 0 ? "is-empty" : ""}`}
                style={{
                  left: `${(x / RADAR_SIZE) * 100}%`,
                  top: `${(y / RADAR_SIZE) * 100}%`,
                }}
              >
                <span className="genre-radar-label-name">{axis.genre_name}</span>
                {axis.watch_count > 0 && (
                  <span className="genre-radar-label-value">{formatted}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <table id={descId} className="sr-only">
        <caption>Genre Breakdown ({metricLabel})</caption>
        <thead>
          <tr>
            <th>Genre</th>
            <th>Watch Count</th>
            <th>Average Rating</th>
          </tr>
        </thead>
        <tbody>
          {axes.map((axis) => (
            <tr key={axis.genre_id}>
              <td>{axis.genre_name}</td>
              <td>{axis.watch_count}</td>
              <td>{axis.average_rating.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {genres.length > 0 && (
        <div className="genre-bars-list" role="group" aria-label="Genres ordered by watch count">
          {genres.slice(0, 6).map((g) => {
            const pct = totalWatches > 0 ? Math.round((g.watch_count / totalWatches) * 100) : 0;
            if (onSelectGenre) {
              return (
                <button
                  key={g.genre_id}
                  type="button"
                  className="genre-bar-btn"
                  aria-label={`Filter library by ${g.genre_name}`}
                  onClick={() => onSelectGenre(g.genre_id)}
                >
                  <span>{g.genre_name}</span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.max(6, pct)}%` }} />
                  </div>
                  <span className="muted">
                    {g.watch_count} · {g.average_rating.toFixed(1)} ★
                  </span>
                </button>
              );
            }
            return (
              <div key={g.genre_id} className="genre-bar-btn">
                <span>{g.genre_name}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.max(6, pct)}%` }} />
                </div>
                <span className="muted">
                  {g.watch_count} · {g.average_rating.toFixed(1)} ★
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
