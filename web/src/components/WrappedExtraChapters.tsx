import type { WrappedResponse } from "../api/client";
import { wrappedShowcaseCountClass } from "../utils/wrappedHelpers";
import { PosterArtwork } from "./PosterArtwork";
import { WrappedMovieSpotlight } from "./WrappedStageVisuals";

const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WrappedWorldPassport({
  passport,
}: {
  passport: WrappedResponse["world_passport"];
}) {
  if (!passport) return null;
  return (
    <div className="wrapped-stat-box" style={{ marginTop: 10 }}>
      <div className="bento-card-head">
        <span className="muted">World Passport</span>
        <span className="badge">
          {passport.language_count}{" "}
          {passport.language_count === 1 ? "language" : "languages"} ·{" "}
          {passport.non_english_pct.toFixed(0)}% international
        </span>
      </div>
      <div className="header-actions" style={{ marginTop: 6 }}>
        {passport.top_languages.map((lang) => (
          <span key={lang.language} className="badge">
            {lang.language.toUpperCase()} · {lang.share_pct.toFixed(0)}%
          </span>
        ))}
      </div>
    </div>
  );
}

export function WrappedExtraChapterSlide({
  slideId,
  report,
}: {
  slideId: string;
  report: WrappedResponse;
}) {
  if (slideId === "rhythm" && report.rhythm) {
    const rhy = report.rhythm;
    const maxWd = Math.max(1, ...rhy.weekday_counts);
    let activeStep = 0;
    return (
      <div className="wrapped-chapter-split">
        <div className="wrapped-chapter-col">
          <span className="wrapped-kicker">Viewing Rhythm</span>
          <h3 className="wrapped-hero-stat">{rhy.signature_weekday} Nights</h3>
          <div className="wrapped-weekday-strip" aria-hidden="true">
            {rhy.weekday_counts.map((cnt, idx) => {
              const isActive = cnt > 0;
              const stepIdx = isActive ? activeStep++ : 0;
              return (
                <div
                  key={WEEKDAY_SHORT[idx]}
                  className={`wrapped-wd-col${isActive ? " is-active" : ""}`}
                  style={isActive ? ({ "--wd-step-idx": stepIdx } as React.CSSProperties) : undefined}
                >
                  <span className="wrapped-wd-count">{isActive ? cnt : ""}</span>
                  <div className="wrapped-wd-track">
                    <div
                      className="wrapped-wd-fill"
                      style={{ height: `${isActive ? Math.max(14, Math.round((cnt / maxWd) * 100)) : 0}%` }}
                    />
                  </div>
                  <span className="muted" style={{ fontSize: "0.75rem" }}>
                    {WEEKDAY_SHORT[idx]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="wrapped-era-stack">
          {rhy.marathon_day && (
            <WrappedMovieSpotlight
              tag={`Marathon Day · ${rhy.marathon_day.date}`}
              title={`${rhy.marathon_day.watch_count} films (${rhy.marathon_day.total_minutes}m)`}
            />
          )}
          {rhy.longest_movie && (
            <WrappedMovieSpotlight
              tag="Longest Watch"
              title={rhy.longest_movie.title}
              meta={rhy.longest_movie.metric_label}
              posterUrl={rhy.longest_movie.poster_url}
            />
          )}
          {rhy.shortest_movie && (
            <WrappedMovieSpotlight
              tag="Quickest Watch"
              title={rhy.shortest_movie.title}
              meta={rhy.shortest_movie.metric_label}
              posterUrl={rhy.shortest_movie.poster_url}
            />
          )}
        </div>
      </div>
    );
  }

  if (slideId === "hits" && report.hits) {
    const hits = report.hits;
    const countCls = wrappedShowcaseCountClass(hits.movies.length);
    return (
      <div className="wrapped-showcase-center">
        <div className="wrapped-showcase-head">
          <span className="wrapped-kicker">Pure Gold</span>
          <h3 className="wrapped-hero-stat">{hits.five_star_count} Five-Star Hits</h3>
          <p className="wrapped-lead">
            {hits.hit_rate_pct.toFixed(1)}% of your watches earned a perfect 5 ★ rating.
          </p>
        </div>
        <div className={`wrapped-showcase-posters ${countCls}`} aria-hidden="true">
          {hits.movies.map((m) => (
            <div key={m.movie_id} className="wrapped-poster-grid-item">
              <PosterArtwork posterUrl={m.poster_url} title={m.title} size="md" />
              <span className="wrapped-poster-caption">{m.title}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slideId === "duds" && report.duds) {
    const duds = report.duds;
    const countCls = wrappedShowcaseCountClass(duds.movies.length);
    return (
      <div className="wrapped-showcase-center">
        <div className="wrapped-showcase-head">
          <span className="wrapped-kicker">Rough Cuts</span>
          <h3 className="wrapped-hero-stat">{duds.title}</h3>
          <p className="wrapped-lead">
            {duds.count} {duds.count === 1 ? "film" : "films"} ({duds.wasted_hours.toFixed(1)}h) ·{" "}
            {duds.one_and_done_count} marked One &amp; Done.
          </p>
        </div>
        <div className={`wrapped-showcase-posters ${countCls}`} aria-hidden="true">
          {duds.movies.map((m) => (
            <div key={m.movie_id} className="wrapped-poster-grid-item">
              <PosterArtwork posterUrl={m.poster_url} title={m.title} size="md" />
              <span className="wrapped-poster-caption">{m.title}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slideId === "hot_takes" && report.hot_takes) {
    const ht = report.hot_takes;
    const sign = ht.mean_delta > 0 ? "+" : "";
    return (
      <div className="wrapped-showcase-center">
        <div className="wrapped-showcase-head">
          <span className="wrapped-kicker">Critic Calibration</span>
          <h3 className="wrapped-hero-stat">{ht.persona_title}</h3>
          <p className="wrapped-lead">
            Average delta {sign}
            {ht.mean_delta.toFixed(2)} ★ vs TMDB across {ht.compared_count} films.
          </p>
        </div>
        <div className="wrapped-versus-grid">
          {ht.underrated_gem && (
            <WrappedMovieSpotlight
              variant="versus"
              tag="Biggest Champion"
              title={ht.underrated_gem.title}
              meta={ht.underrated_gem.metric_label}
              posterUrl={ht.underrated_gem.poster_url}
            />
          )}
          {ht.hot_take && (
            <WrappedMovieSpotlight
              variant="versus"
              tag="Toughest Hot Take"
              title={ht.hot_take.title}
              meta={ht.hot_take.metric_label}
              posterUrl={ht.hot_take.poster_url}
            />
          )}
        </div>
      </div>
    );
  }

  if (slideId === "crew" && report.crew) {
    const crew = report.crew;
    return (
      <div className="wrapped-chapter-split">
        <div className="wrapped-chapter-col">
          <span className="wrapped-kicker">Movie Crew &amp; Tags</span>
          <h3 className="wrapped-hero-stat">
            {crew.top_companion ? crew.top_companion.name : "Signature Vibes"}
          </h3>
          <p className="wrapped-lead">
            {crew.crew_pct.toFixed(0)}% with crew · {crew.solo_pct.toFixed(0)}% solo
          </p>
          {crew.top_tags.length > 0 && (
            <div className="header-actions">
              {crew.top_tags.map((t) => (
                <span key={t.tag} className="badge">
                  #{t.tag} ({t.watch_count})
                </span>
              ))}
            </div>
          )}
        </div>
        {crew.companions.length > 0 && (
          <div className="wrapped-cast-grid">
            {crew.companions.map((c) => {
              const sample = c.sample_movies[0];
              return (
                <div key={c.name} className="wrapped-cast-card">
                  {sample && (
                    <PosterArtwork posterUrl={sample.poster_url} title={sample.title} size="sm" />
                  )}
                  <div className="wrapped-bookend-meta">
                    <strong>{c.name}</strong>
                    <span className="muted">
                      {c.watch_count}x · {c.average_rating.toFixed(1)} ★
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return null;
}
