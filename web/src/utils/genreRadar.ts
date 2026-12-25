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

export const TMDB_GENRE_OPTIONS: ReadonlyArray<{ id: number; name: string }> = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 18, name: "Drama" },
  { id: 14, name: "Fantasy" },
  { id: 27, name: "Horror" },
  { id: 9648, name: "Mystery" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
  { id: 53, name: "Thriller" },
];

const DEFAULT_GENRE_IDS = new Set([28, 35, 18, 27, 10749, 878]);
const DEFAULT_GENRES = TMDB_GENRE_OPTIONS.filter((g) => DEFAULT_GENRE_IDS.has(g.id));

export function buildRadarAxes(genres: ReadonlyArray<GenreDatum>): GenreDatum[] {
  const top = genres.slice(0, MAX_RADAR_GENRES);
  if (top.length >= MAX_RADAR_GENRES) {
    return [...top];
  }
  const existing = new Set(top.map((g) => g.genre_id));
  const padded = [...top];
  for (const fallback of DEFAULT_GENRES) {
    if (padded.length >= MAX_RADAR_GENRES) break;
    if (!existing.has(fallback.id)) {
      padded.push({
        genre_id: fallback.id,
        genre_name: fallback.name,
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

export function radiiToPolygonPoints(
  radii: readonly number[],
  center = RADAR_CENTER,
): string {
  if (radii.length === 0) return "";
  const angleStep = 360 / radii.length;
  return radii
    .map((r, idx) => {
      const { x, y } = polarToCartesian(idx * angleStep, r, center);
      return `${x},${y}`;
    })
    .join(" ");
}

export function createGridPolygon(level: number, totalLevels: number, sides: number): string {
  const radius = (level / totalLevels) * RADAR_RADIUS;
  return radiiToPolygonPoints(Array.from({ length: sides }, () => radius));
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
  const radii = axes.map((axis) => {
    const val = getMetricValue(axis, metric);
    return (Math.max(0, Math.min(val, maxVal)) / maxVal) * RADAR_RADIUS;
  });
  return radiiToPolygonPoints(radii);
}

export type RadarLabelPosition = "top" | "right" | "bottom" | "left";

export function formatRadarAxisLabel(name: string): string {
  return name.trim().toLowerCase() === "science fiction" ? "Sci-Fi" : name;
}

export function getRadarLabelPosition(angleDeg: number): RadarLabelPosition {
  const norm = ((angleDeg % 360) + 360) % 360;
  if (norm < 15 || norm >= 345) return "top";
  if (norm > 165 && norm < 195) return "bottom";
  return norm < 180 ? "right" : "left";
}

export function getRadarLabelRadius(pos: RadarLabelPosition): number {
  return pos === "top" || pos === "bottom" ? RADAR_RADIUS + 20 : RADAR_RADIUS + 16;
}
