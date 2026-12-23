import { useEffect, useState } from "react";
import type { WrappedResponse } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";
import { WatchFormatIcon } from "./WatchFormatIcon";

function resolveSlidePoster(slideId: string, report: WrappedResponse): string | null {
  const podium = report.podium;
  if (slideId === "rhythm") {
    return report.rhythm?.longest_movie?.poster_url ?? podium[0]?.poster_url ?? null;
  }
  if (slideId === "hits") {
    return report.hits?.movies[0]?.poster_url ?? podium[0]?.poster_url ?? null;
  }
  if (slideId === "duds") {
    return report.duds?.movies[0]?.poster_url ?? podium[0]?.poster_url ?? null;
  }
  if (slideId === "hot_takes") {
    return (
      report.hot_takes?.underrated_gem?.poster_url ??
      report.hot_takes?.hot_take?.poster_url ??
      podium[0]?.poster_url ??
      null
    );
  }
  if (slideId === "crew") {
    return report.crew?.top_companion?.sample_movies[0]?.poster_url ?? podium[0]?.poster_url ?? null;
  }
  if (slideId === "genres") {
    return podium[1]?.poster_url ?? podium[0]?.poster_url ?? null;
  }
  if (slideId === "credits") {
    return podium[2]?.poster_url ?? podium[0]?.poster_url ?? null;
  }
  if (slideId === "eras") {
    return (
      report.biggest_blockbuster?.poster_url ??
      report.hidden_gem?.poster_url ??
      podium[0]?.poster_url ??
      null
    );
  }
  return podium[0]?.poster_url ?? null;
}

export function WrappedBackdropWash({
  slideId,
  report,
}: {
  slideId: string;
  report: WrappedResponse;
}) {
  const posterUrl = resolveSlidePoster(slideId, report);
  const [hiddenUrl, setHiddenUrl] = useState<string | null>(null);

  useEffect(() => {
    setHiddenUrl(null);
  }, [posterUrl]);

  const showPoster = Boolean(posterUrl && hiddenUrl !== posterUrl);

  return (
    <div className="wrapped-stage-layers" aria-hidden="true">
      {showPoster && posterUrl && (
        <img
          src={posterUrl}
          alt=""
          className={`wrapped-poster-wash ${slideId === "podium" ? "is-podium" : ""}`}
          decoding="async"
          onError={() => setHiddenUrl(posterUrl)}
        />
      )}
      <div className="wrapped-vignette-scrim" />
    </div>
  );
}

export function WrappedGenreAuraSvg({ genres }: { genres: WrappedResponse["genres"] }) {
  const items = genres.slice(0, 6);
  if (items.length === 0) return null;
  const maxWatches = Math.max(...items.map((g) => g.watch_count), 1);
  const cx = 80;
  const cy = 80;
  const maxR = 54;

  const points = items.map((g, idx) => {
    const angle = (Math.PI * 2 * idx) / items.length - Math.PI / 2;
    const ratio = 0.28 + 0.72 * (g.watch_count / maxWatches);
    const r = maxR * ratio;
    return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
  });

  return (
    <div className="wrapped-genre-aura-box">
      <svg
        aria-hidden="true"
        width="212"
        height="212"
        viewBox="0 0 160 160"
        className="wrapped-genre-aura-svg"
      >
        {[0.35, 0.68, 1].map((scale) => (
          <circle
            key={scale}
            cx={cx}
            cy={cy}
            r={maxR * scale}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
        ))}
        {items.length >= 3 ? (
          <polygon
            points={points.join(" ")}
            fill="rgba(45, 212, 191, 0.30)"
            stroke="#5eead4"
            strokeWidth="2"
          />
        ) : (
          <circle
            cx={cx}
            cy={cy}
            r={maxR * 0.72}
            fill="rgba(45, 212, 191, 0.28)"
            stroke="#5eead4"
            strokeWidth="2"
          />
        )}
      </svg>
    </div>
  );
}

export function WrappedEraTimeline({ report }: { report: WrappedResponse }) {
  const formatTotal = report.format_breakdown.reduce((sum, f) => sum + f.count, 0) || 1;
  return (
    <div className="wrapped-era-stack">
      {report.era_span && (
        <div className="wrapped-stat-box">
          <div className="wrapped-era-labels">
            <span>{report.era_span.oldest_year}</span>
            <span className="muted">Era Span</span>
            <span>{report.era_span.newest_year}</span>
          </div>
          <svg aria-hidden="true" width="100%" height="14" viewBox="0 0 240 14">
            <rect x="0" y="5" width="240" height="4" rx="2" fill="rgba(255,255,255,0.18)" />
            <rect x="12" y="5" width="216" height="4" rx="2" fill="#fbbf24" />
            <circle cx="12" cy="7" r="5" fill="#fbbf24" />
            <circle cx="228" cy="7" r="5" fill="#38bdf8" />
          </svg>
          <div className="wrapped-era-titles">
            <span>{report.era_span.oldest_title}</span>
            <span>{report.era_span.newest_title}</span>
          </div>
        </div>
      )}

      {report.biggest_blockbuster && (
        <div className="wrapped-spotlight-card">
          <PosterArtwork
            posterUrl={report.biggest_blockbuster.poster_url}
            title={report.biggest_blockbuster.title}
            size="sm"
          />
          <div className="wrapped-bookend-meta">
            <span className="wrapped-bookend-tag">Biggest Blockbuster</span>
            <strong>{report.biggest_blockbuster.title}</strong>
            <span className="muted">{report.biggest_blockbuster.metric_label}</span>
          </div>
        </div>
      )}
      {report.hidden_gem && (
        <div className="wrapped-spotlight-card">
          <PosterArtwork
            posterUrl={report.hidden_gem.poster_url}
            title={report.hidden_gem.title}
            size="sm"
          />
          <div className="wrapped-bookend-meta">
            <span className="wrapped-bookend-tag">Hidden Gem</span>
            <strong>{report.hidden_gem.title}</strong>
            <span className="muted">{report.hidden_gem.metric_label}</span>
          </div>
        </div>
      )}

      {report.format_breakdown.length > 0 && (
        <div className="wrapped-stat-box">
          <span className="muted">Viewing Venues</span>
          <div className="wrapped-format-meters">
            {report.format_breakdown.map((f) => {
              const pct = Math.round((f.count / formatTotal) * 100);
              return (
                <div key={f.watch_format} className="wrapped-format-row">
                  <span className="wrapped-format-name watch-format-inline">
                    <WatchFormatIcon format={f.watch_format} />
                    <span>{f.watch_format}</span>
                  </span>
                  <div className="wrapped-format-track">
                    <div className="wrapped-format-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="muted">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function WrappedPodiumCollage({ podium }: { podium: WrappedResponse["podium"] }) {
  const topThree = podium.slice(0, 3);
  const staggered =
    topThree.length === 3
      ? [
          { movie: topThree[1], rank: 2, cls: "is-second" },
          { movie: topThree[0], rank: 1, cls: "is-first" },
          { movie: topThree[2], rank: 3, cls: "is-third" },
        ]
      : topThree.map((movie, idx) => ({ movie, rank: idx + 1, cls: idx === 0 ? "is-first" : "" }));

  return (
    <div className="wrapped-podium-stage">
      {staggered.map(({ movie, rank, cls }) => (
        <div key={movie.movie_id} className={`wrapped-podium-col ${cls}`}>
          <div className={`wrapped-podium-slot ${cls}`}>
            <span className="badge wrapped-rank-badge">#{rank}</span>
            <div className="wrapped-podium-poster">
              <PosterArtwork posterUrl={movie.poster_url} title={movie.title} size="md" />
            </div>
            <strong className="wrapped-podium-title">{movie.title}</strong>
            <span className="muted">
              {movie.rating} ★ {movie.is_favorite ? "· ♥" : ""}
            </span>
          </div>
          <div className={`wrapped-pedestal ${cls}`} aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
