import type { WrappedResponse } from "../../api/client";
import { useAnimatedNumbers } from "../../hooks/useAnimatedNumbers";
import {
  apportionSliceWholePercentages,
  apportionWholePercentages,
} from "../../utils/percentages";
import { formatLanguageDisplayName } from "../../utils/wrappedHelpers";
import { PosterArtwork } from "../common/PosterArtwork";
import { WrappedDirectorPosterStack } from "./WrappedChapterPosters";
import { DudsShowcase, HitsShowcase, HotTakesShowcase } from "./WrappedShowcaseChapters";
import { WrappedMovieSpotlight } from "./WrappedStageVisuals";

const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WrappedWorldPassport({
  passport,
}: {
  passport: WrappedResponse["world_passport"];
}) {
  if (!passport) return null;
  const langPcts = apportionSliceWholePercentages(
    passport.top_languages.map((l) => ({ count: l.watch_count, sharePct: l.share_pct })),
  );
  return (
    <div className="wrapped-stat-box" style={{ marginTop: 6 }}>
      <div className="bento-card-head">
        <span className="muted">World Passport</span>
        <span className="badge">
          {passport.language_count}{" "}
          {passport.language_count === 1 ? "language" : "languages"} ·{" "}
          {passport.non_english_pct.toFixed(0)}% international
        </span>
      </div>
      <div className="wrapped-format-track" aria-hidden="true">
        <div
          className="wrapped-passport-fill"
          style={{ width: `${Math.min(100, Math.max(4, passport.non_english_pct))}%` }}
        />
      </div>
      <div className="header-actions" style={{ marginTop: 6 }}>
        {passport.top_languages.map((lang, idx) => (
          <span
            key={lang.language}
            className="badge wrapped-passport-stamp"
            style={{ "--stagger-idx": idx } as React.CSSProperties}
          >
            {formatLanguageDisplayName(lang.language)} · {langPcts[idx]}%
          </span>
        ))}
      </div>
    </div>
  );
}

function CrewChapterSlide({ crew }: { crew: NonNullable<WrappedResponse["crew"]> }) {
  const [targetCrewPct, targetSoloPct] = apportionWholePercentages([crew.crew_pct, crew.solo_pct]);
  const animated = useAnimatedNumbers(
    { crewPct: targetCrewPct, soloPct: targetSoloPct },
    480,
  );
  const hasCompanions = crew.companions.length > 0;
  const header = (
    <>
      <span className="wrapped-kicker">Movie Crew &amp; Tags</span>
      <h3 className="wrapped-hero-stat">
        {crew.top_companion ? crew.top_companion.name : "Signature Vibes"}
      </h3>
      <div className="wrapped-crew-meter" aria-label={`${targetCrewPct}% with crew, ${targetSoloPct}% solo`}>
        <div className="wrapped-crew-meter-labels">
          <span>{Math.round(animated.crewPct)}% with crew</span>
          <span>{Math.round(animated.soloPct)}% solo</span>
        </div>
        <div className="wrapped-crew-track" aria-hidden="true">
          <div className="wrapped-crew-bar is-crew" style={{ width: `${crew.crew_pct}%` }} />
          <div className="wrapped-crew-bar is-solo" style={{ width: `${crew.solo_pct}%` }} />
        </div>
      </div>
      {crew.top_companion && (
        <div className="wrapped-copilot-card">
          <div className="wrapped-bookend-meta">
            <span className="wrapped-bookend-tag">Top Co-Pilot</span>
            <strong>{crew.top_companion.name}</strong>
            <span className="muted">
              {crew.top_companion.watch_count}x · {crew.top_companion.average_rating.toFixed(1)} ★
            </span>
          </div>
          <WrappedDirectorPosterStack movies={crew.top_companion.sample_movies} rowIndex={0} />
        </div>
      )}
      {crew.top_tags.length > 0 && (
        <div className="header-actions" style={!hasCompanions ? { justifyContent: "center" } : undefined}>
          {crew.top_tags.map((t, idx) => (
            <span
              key={t.tag}
              className={`badge wrapped-vibe-tag${idx < 2 ? " is-top-tag" : ""}`}
              style={{ "--stagger-idx": idx } as React.CSSProperties}
            >
              #{t.tag} ({t.watch_count})
            </span>
          ))}
        </div>
      )}
    </>
  );

  if (!hasCompanions) {
    return <div className="wrapped-showcase-center">{header}</div>;
  }

  return (
    <div className="wrapped-chapter-split">
      <div className="wrapped-chapter-col">{header}</div>
      <div className="wrapped-cast-grid">
        {crew.companions.map((c, idx) => {
          const sample = c.sample_movies[0];
          return (
            <div
              key={c.name}
              className={`wrapped-cast-card${idx === 0 ? " is-top-billed" : ""}`}
              style={{ "--stagger-idx": idx } as React.CSSProperties}
            >
              {sample && <PosterArtwork posterUrl={sample.poster_url} title={sample.title} size="sm" />}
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
    return <HitsShowcase hits={report.hits} />;
  }

  if (slideId === "duds" && report.duds) {
    return <DudsShowcase duds={report.duds} />;
  }

  if (slideId === "hot_takes" && report.hot_takes) {
    return <HotTakesShowcase ht={report.hot_takes} />;
  }

  if (slideId === "crew" && report.crew) {
    return <CrewChapterSlide crew={report.crew} />;
  }

  return null;
}
