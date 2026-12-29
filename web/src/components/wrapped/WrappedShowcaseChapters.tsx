import type { WrappedResponse } from "../../api/client";
import { useAnimatedNumbers } from "../../hooks/useAnimatedNumbers";
import { parseHotTakeMetric, wrappedShowcaseCountClass } from "../../utils/wrappedHelpers";
import { PosterArtwork } from "../common/PosterArtwork";
import { WrappedMovieSpotlight } from "./WrappedStageVisuals";

const FIVE_STARS = [0, 1, 2, 3, 4];

function StarCrestSvg({ className, idx }: { className: string; idx: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      style={{ "--stagger-idx": idx } as React.CSSProperties}
      aria-hidden="true"
    >
      <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" />
    </svg>
  );
}

export function HitsShowcase({ hits }: { hits: NonNullable<WrappedResponse["hits"]> }) {
  const animated = useAnimatedNumbers(
    { count: hits.five_star_count, rate: hits.hit_rate_pct },
    500,
  );
  const countCls = wrappedShowcaseCountClass(hits.movies.length);
  return (
    <div className="wrapped-showcase-center wrapped-hits-stage">
      <div className="wrapped-gold-motes" aria-hidden="true">
        {FIVE_STARS.map((i) => (
          <span key={i} className="wrapped-mote" style={{ "--stagger-idx": i } as React.CSSProperties} />
        ))}
      </div>
      <div className="wrapped-showcase-head">
        <div className="wrapped-star-crest" aria-hidden="true">
          {FIVE_STARS.map((i) => (
            <StarCrestSvg key={i} idx={i} className="wrapped-star-pip is-lit" />
          ))}
        </div>
        <span className="wrapped-kicker">Pure Gold</span>
        <h3 className="wrapped-hero-stat">{Math.round(animated.count)} Five-Star Hits</h3>
        <p className="wrapped-lead">
          {animated.rate.toFixed(1)}% of your watches earned a perfect 5 ★ rating.
        </p>
      </div>
      <div className={`wrapped-showcase-posters ${countCls}`} aria-hidden="true">
        {hits.movies.map((m, idx) => (
          <div
            key={m.movie_id}
            className="wrapped-poster-grid-item is-hit"
            style={{ "--stagger-idx": idx } as React.CSSProperties}
          >
            <div className="wrapped-hit-poster-frame">
              <PosterArtwork posterUrl={m.poster_url} title={m.title} size="md" />
            </div>
            <span className="wrapped-poster-caption">{m.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DudsShowcase({ duds }: { duds: NonNullable<WrappedResponse["duds"]> }) {
  const animated = useAnimatedNumbers({ wasted: duds.wasted_hours }, 500);
  const countCls = wrappedShowcaseCountClass(duds.movies.length);
  const emberCount = duds.mode === "one_star" ? 1 : 2;
  const stampText = duds.mode === "one_star" ? "1 ★ CUT" : "ROUGH CUT";

  return (
    <div className="wrapped-showcase-center">
      <div className="wrapped-showcase-head">
        <div className="wrapped-star-crest is-duds" aria-hidden="true">
          {FIVE_STARS.map((i) => (
            <StarCrestSvg
              key={i}
              idx={i}
              className={`wrapped-star-pip ${i < emberCount ? "is-ember" : "is-extinguished"}`}
            />
          ))}
        </div>
        <div className="wrapped-dud-badges">
          <span className="wrapped-kicker">Rough Cuts</span>
          <span className="wrapped-rough-stamp">{stampText}</span>
          <span className="wrapped-timecode-pill">{animated.wasted.toFixed(1)}h lost</span>
        </div>
        <h3 className="wrapped-hero-stat">{duds.title}</h3>
        <p className="wrapped-lead">
          {duds.count} {duds.count === 1 ? "film" : "films"} ({duds.wasted_hours.toFixed(1)}h) ·{" "}
          {duds.one_and_done_count} marked One &amp; Done.
        </p>
      </div>
      <div className={`wrapped-showcase-posters ${countCls}`} aria-hidden="true">
        {duds.movies.map((m, idx) => (
          <div
            key={m.movie_id}
            className={`wrapped-poster-grid-item is-dud ${idx % 2 === 0 ? "is-tilt-even" : "is-tilt-odd"}`}
            style={{ "--stagger-idx": idx } as React.CSSProperties}
          >
            <PosterArtwork posterUrl={m.poster_url} title={m.title} size="md" />
            <span className="wrapped-poster-caption">{m.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HotTakeBars({ metricLabel }: { metricLabel: string }) {
  const parsed = parseHotTakeMetric(metricLabel);
  if (!parsed) return null;
  const userPct = Math.min(100, Math.max(0, (parsed.userRating / 5) * 100));
  const tmdbPct = Math.min(100, Math.max(0, (parsed.tmdbRating / 5) * 100));
  return (
    <div className="wrapped-ht-bars" aria-hidden="true">
      <div className="wrapped-ht-bar-row">
        <span className="muted">You</span>
        <div className="wrapped-ht-track">
          <div className="wrapped-ht-fill is-user" style={{ width: `${userPct}%` }} />
        </div>
        <span>{parsed.userRating.toFixed(1)}★</span>
      </div>
      <div className="wrapped-ht-bar-row">
        <span className="muted">TMDB</span>
        <div className="wrapped-ht-track">
          <div className="wrapped-ht-fill is-tmdb" style={{ width: `${tmdbPct}%` }} />
        </div>
        <span>{parsed.tmdbRating.toFixed(1)}★</span>
      </div>
    </div>
  );
}

export function HotTakesShowcase({ ht }: { ht: NonNullable<WrappedResponse["hot_takes"]> }) {
  const animated = useAnimatedNumbers({ delta: ht.mean_delta }, 520);
  const sign = ht.mean_delta > 0 ? "+" : "";
  const clampedNorm = Math.max(-1, Math.min(1, animated.delta / 3));
  const fillLeftPct = clampedNorm >= 0 ? 50 : 50 + clampedNorm * 50;
  const fillWidthPct = Math.max(2, Math.abs(clampedNorm) * 50);
  const markerPct = 50 + clampedNorm * 50;

  return (
    <div className="wrapped-showcase-center">
      <div className="wrapped-showcase-head">
        <span className="wrapped-kicker">Critic Calibration</span>
        <h3 className="wrapped-hero-stat">{ht.persona_title}</h3>
        <p className="wrapped-lead">
          Average delta {sign}
          {animated.delta.toFixed(2)} ★ vs TMDB across {ht.compared_count} films.
        </p>
        <div className="wrapped-cal-gauge" aria-hidden="true">
          <div className="wrapped-cal-labels">
            <span>Tougher Critic</span>
            <span>0</span>
            <span>Generous Fan</span>
          </div>
          <div className="wrapped-cal-track">
            <div className="wrapped-cal-zero" />
            <div
              className={`wrapped-cal-fill ${ht.mean_delta >= 0 ? "is-pos" : "is-neg"}`}
              style={{ left: `${fillLeftPct}%`, width: `${fillWidthPct}%` }}
            />
            <div className="wrapped-cal-marker" style={{ left: `${markerPct}%` }} />
          </div>
        </div>
      </div>
      <div className="wrapped-versus-grid is-clash">
        {ht.underrated_gem && (
          <div className="wrapped-versus-slot is-champion">
            <WrappedMovieSpotlight
              variant="versus"
              tag="Biggest Champion"
              title={ht.underrated_gem.title}
              meta={ht.underrated_gem.metric_label}
              posterUrl={ht.underrated_gem.poster_url}
            />
            <HotTakeBars metricLabel={ht.underrated_gem.metric_label} />
          </div>
        )}
        {ht.underrated_gem && ht.hot_take && (
          <div className="wrapped-vs-medallion" aria-hidden="true">
            VS
          </div>
        )}
        {ht.hot_take && (
          <div className="wrapped-versus-slot is-hot-take">
            <WrappedMovieSpotlight
              variant="versus"
              tag="Toughest Hot Take"
              title={ht.hot_take.title}
              meta={ht.hot_take.metric_label}
              posterUrl={ht.hot_take.poster_url}
            />
            <HotTakeBars metricLabel={ht.hot_take.metric_label} />
          </div>
        )}
      </div>
    </div>
  );
}
