import { useEffect, useState } from "react";
import type { WrappedResponse } from "../../api/client";
import { radiiToPolygonPoints } from "../../utils/genreRadar";
import { apportionWholePercentages } from "../../utils/percentages";
import { orderPodiumDisplay } from "../../utils/wrappedHelpers";
import { PosterArtwork } from "../common/PosterArtwork";
import { WatchFormatIcon } from "../library/WatchFormatIcon";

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

  const radii = items.map((g) => maxR * (0.28 + 0.72 * (g.watch_count / maxWatches)));
  const points = radiiToPolygonPoints(radii, cx);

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
            points={points}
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

export function WrappedMovieSpotlight({
  tag,
  title,
  meta,
  posterUrl,
  posterTitle,
  variant = "spotlight",
}: {
  tag: string;
  title: string;
  meta?: string;
  posterUrl?: string | null;
  posterTitle?: string;
  variant?: "spotlight" | "versus";
}) {
  const isVersus = variant === "versus";
  const hasPoster = posterUrl !== undefined || posterTitle !== undefined;
  return (
    <div className={isVersus ? "wrapped-versus-card" : "wrapped-spotlight-card"}>
      {hasPoster && (
        <PosterArtwork
          posterUrl={posterUrl ?? null}
          title={posterTitle ?? title}
          size={isVersus ? "md" : "sm"}
        />
      )}
      <div className="wrapped-bookend-meta">
        <span className="wrapped-bookend-tag">{tag}</span>
        <strong>{title}</strong>
        {meta && <span className="muted">{meta}</span>}
      </div>
    </div>
  );
}

export function WrappedEraTimeline({ report }: { report: WrappedResponse }) {
  const formatPcts = apportionWholePercentages(report.format_breakdown.map((f) => f.count));
  return (
    <div className="wrapped-era-stack">
      {report.era_span && (
        <div className="wrapped-stat-box">
          <div className="wrapped-era-labels">
            <span>{report.era_span.oldest_year}</span>
            <span className="badge">
              {Math.max(0, report.era_span.newest_year - report.era_span.oldest_year)} yr span
            </span>
            <span>{report.era_span.newest_year}</span>
          </div>
          <svg aria-hidden="true" width="100%" height="14" viewBox="0 0 240 14">
            <rect x="12" y="5" width="216" height="4" rx="2" fill="rgba(255,255,255,0.16)" />
            <line
              x1="12"
              y1="7"
              x2="228"
              y2="7"
              stroke="#fbbf24"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={1}
              className="wrapped-era-line"
            />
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
        <WrappedMovieSpotlight
          tag="Biggest Blockbuster"
          title={report.biggest_blockbuster.title}
          meta={report.biggest_blockbuster.metric_label}
          posterUrl={report.biggest_blockbuster.poster_url}
        />
      )}
      {report.hidden_gem && (
        <WrappedMovieSpotlight
          tag="Hidden Gem"
          title={report.hidden_gem.title}
          meta={report.hidden_gem.metric_label}
          posterUrl={report.hidden_gem.poster_url}
        />
      )}

      {report.format_breakdown.length > 0 && (
        <div className="wrapped-stat-box">
          <span className="muted">Viewing Venues</span>
          <div className="wrapped-format-meters">
            {report.format_breakdown.map((f, idx) => {
              const pct = formatPcts[idx];
              return (
                <div
                  key={f.watch_format}
                  className="wrapped-format-row"
                  style={{ "--stagger-idx": idx } as React.CSSProperties}
                >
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
  const staggered = orderPodiumDisplay(podium);

  return (
    <div className="wrapped-podium-stage">
      {staggered.map(({ movie, rank, cls }) => (
        <div key={movie.movie_id} className={`wrapped-podium-col ${cls}`}>
          <div className={`wrapped-podium-slot ${cls}`}>
            {rank === 1 && (
              <svg viewBox="0 0 120 120" className="wrapped-podium-starburst" aria-hidden="true">
                <g stroke="rgba(251, 191, 36, 0.45)" strokeWidth="1.5">
                  <line x1="60" y1="6" x2="60" y2="28" />
                  <line x1="60" y1="92" x2="60" y2="114" />
                  <line x1="6" y1="60" x2="28" y2="60" />
                  <line x1="92" y1="60" x2="114" y2="60" />
                  <line x1="22" y1="22" x2="38" y2="38" />
                  <line x1="82" y1="82" x2="98" y2="98" />
                  <line x1="98" y1="22" x2="82" y2="38" />
                  <line x1="38" y1="82" x2="22" y2="98" />
                </g>
              </svg>
            )}
            <span className="badge wrapped-rank-badge">
              {rank === 1 ? "♛ #1" : `#${rank}`}
            </span>
            <div className="wrapped-podium-poster">
              {rank === 1 ? (
                <div className="wrapped-hit-poster-frame">
                  <PosterArtwork posterUrl={movie.poster_url} title={movie.title} size="md" />
                </div>
              ) : (
                <PosterArtwork posterUrl={movie.poster_url} title={movie.title} size="md" />
              )}
            </div>
            <strong className="wrapped-podium-title">{movie.title}</strong>
            <span className="muted">
              {movie.rating} ★ {movie.watch_count > 1 ? `· ${movie.watch_count}×` : ""}
              {movie.is_favorite ? " · ♥" : ""}
            </span>
          </div>
          <div className={`wrapped-pedestal ${cls}`} aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
