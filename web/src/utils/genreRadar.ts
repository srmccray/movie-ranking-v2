export type RadarMetric = "count" | "rating";

export type GenreDatum = {
  genre_id: number;
  genre_name: string;
  watch_count: number;
  average_rating: number;
};

export const RADAR_SIZE = 300;
export const RADAR_CENTER = RADAR_SIZE / 2;
export const RADAR_RADIUS = 102;
export const MAX_RADAR_GENRES = 6;

const DEFAULT_GENRES: ReadonlyArray<{ genre_id: number; genre_name: string }> = [
  { genre_id: 28, genre_name: "Action" },
  { genre_id: 35, genre_name: "Comedy" },
  { genre_id: 18, genre_name: "Drama" },
  { genre_id: 27, genre_name: "Horror" },
  { genre_id: 10749, genre_name: "Romance" },
  { genre_id: 878, genre_name: "Science Fiction" },
];

export function buildRadarAxes(genres: ReadonlyArray<GenreDatum>): GenreDatum[] {
  const top = genres.slice(0, MAX_RADAR_GENRES);
  if (top.length >= MAX_RADAR_GENRES) {
    return [...top];
  }
  const existing = new Set(top.map((g) => g.genre_id));
  const padded = [...top];
  for (const fallback of DEFAULT_GENRES) {
    if (padded.length >= MAX_RADAR_GENRES) break;
    if (!existing.has(fallback.genre_id)) {
      padded.push({
        genre_id: fallback.genre_id,
        genre_name: fallback.genre_name,
        watch_count: 0,
        average_rating: 0,
      });
    }
  }
  return padded;
}

export function polarToCartesian(
  angleDeg: number,
  radius: number,
  center = RADAR_CENTER,
): { x: number; y: number } {
  const radians = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Number((center + radius * Math.cos(radians)).toFixed(2)),
    y: Number((center + radius * Math.sin(radians)).toFixed(2)),
  };
}

export function createGridPolygon(level: number, totalLevels: number, sides: number): string {
  const angleStep = 360 / sides;
  const radius = (level / totalLevels) * RADAR_RADIUS;
  return Array.from({ length: sides }, (_, idx) => {
    const { x, y } = polarToCartesian(idx * angleStep, radius);
    return `${x},${y}`;
  }).join(" ");
}

export function getMetricMax(axes: ReadonlyArray<GenreDatum>, metric: RadarMetric): number {
  if (metric === "rating") return 5;
  return Math.max(1, ...axes.map((g) => g.watch_count));
}

export function getMetricValue(axis: GenreDatum, metric: RadarMetric): number {
  return metric === "rating" ? axis.average_rating : axis.watch_count;
}

export function createDataPolygon(axes: ReadonlyArray<GenreDatum>, metric: RadarMetric): string {
  const maxVal = getMetricMax(axes, metric);
  const angleStep = 360 / axes.length;
  return axes
    .map((axis, idx) => {
      const val = getMetricValue(axis, metric);
      const r = (Math.max(0, Math.min(val, maxVal)) / maxVal) * RADAR_RADIUS;
      const { x, y } = polarToCartesian(idx * angleStep, r);
      return `${x},${y}`;
    })
    .join(" ");
}
