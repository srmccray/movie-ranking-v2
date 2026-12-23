import type { WrappedResponse } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";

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
    return (
      <div className="wrapped-chapter-split">
        <div className="wrapped-chapter-col">
          <span className="wrapped-kicker">Viewing Rhythm</span>
          <h3 className="wrapped-hero-stat">{rhy.signature_weekday} Nights</h3>
          <div className="wrapped-weekday-strip" aria-hidden="true">
            {rhy.weekday_counts.map((cnt, idx) => (
              <div key={WEEKDAY_SHORT[idx]} className="wrapped-wd-col">
                <span className="wrapped-wd-count">{cnt > 0 ? cnt : ""}</span>
                <div className="wrapped-wd-track">
                  <div
                    className="wrapped-wd-fill"
                    style={{ height: `${cnt > 0 ? Math.max(14, Math.round((cnt / maxWd) * 100)) : 0}%` }}
                  />
                </div>
                <span className="muted" style={{ fontSize: "0.75rem" }}>
                  {WEEKDAY_SHORT[idx]}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="wrapped-era-stack">
          {rhy.marathon_day && (
            <div className="wrapped-spotlight-card">
              <div className="wrapped-bookend-meta">
                <span className="wrapped-bookend-tag">Marathon Day · {rhy.marathon_day.date}</span>
                <strong>
                  {rhy.marathon_day.watch_count} films ({rhy.marathon_day.total_minutes}m)
                </strong>
              </div>
            </div>
          )}
          {rhy.longest_movie && (
            <div className="wrapped-spotlight-card">
              <PosterArtwork
                posterUrl={rhy.longest_movie.poster_url}
                title={rhy.longest_movie.title}
                size="sm"
              />
              <div className="wrapped-bookend-meta">
                <span className="wrapped-bookend-tag">Longest Watch</span>
                <strong>{rhy.longest_movie.title}</strong>
                <span className="muted">{rhy.longest_movie.metric_label}</span>
              </div>
            </div>
          )}
          {rhy.shortest_movie && (
            <div className="wrapped-spotlight-card">
              <PosterArtwork
                posterUrl={rhy.shortest_movie.poster_url}
                title={rhy.shortest_movie.title}
                size="sm"
              />
              <div className="wrapped-bookend-meta">
                <span className="wrapped-bookend-tag">Quickest Watch</span>
                <strong>{rhy.shortest_movie.title}</strong>
                <span className="muted">{rhy.shortest_movie.metric_label}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (slideId === "hits" && report.hits) {
    const hits = report.hits;
    const countCls =
      hits.movies.length <= 2
        ? "is-count-sm"
        : hits.movies.length <= 4
          ? "is-count-md"
          : "is-count-lg";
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
    const countCls =
      duds.movies.length <= 2
        ? "is-count-sm"
        : duds.movies.length <= 4
          ? "is-count-md"
          : "is-count-lg";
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
            <div className="wrapped-versus-card">
              <PosterArtwork
                posterUrl={ht.underrated_gem.poster_url}
                title={ht.underrated_gem.title}
                size="md"
              />
              <div className="wrapped-bookend-meta">
                <span className="wrapped-bookend-tag">Biggest Champion</span>
                <strong>{ht.underrated_gem.title}</strong>
                <span className="muted">{ht.underrated_gem.metric_label}</span>
              </div>
            </div>
          )}
          {ht.hot_take && (
            <div className="wrapped-versus-card">
              <PosterArtwork
                posterUrl={ht.hot_take.poster_url}
                title={ht.hot_take.title}
                size="md"
              />
              <div className="wrapped-bookend-meta">
                <span className="wrapped-bookend-tag">Toughest Hot Take</span>
                <strong>{ht.hot_take.title}</strong>
                <span className="muted">{ht.hot_take.metric_label}</span>
              </div>
            </div>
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
