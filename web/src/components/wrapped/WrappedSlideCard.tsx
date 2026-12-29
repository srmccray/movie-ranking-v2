import { useMemo } from "react";
import type { WrappedResponse } from "../../api/client";
import { useAnimatedNumbers } from "../../hooks/useAnimatedNumbers";
import { LoadingSpinner } from "../common/LoadingSpinner";
import { PosterArtwork } from "../common/PosterArtwork";
import {
  WrappedDirectorPosterStack,
  WrappedEraBookends,
  WrappedGenreTriptych,
  WrappedOpeningGallery,
} from "./WrappedChapterPosters";
import { WrappedExtraChapterSlide, WrappedWorldPassport } from "./WrappedExtraChapters";
import {
  WrappedEraTimeline,
  WrappedGenreAuraSvg,
  WrappedPodiumCollage,
} from "./WrappedStageVisuals";

type Props = {
  slideId: string;
  report: WrappedResponse;
  periodLabel: string;
  isFinalSlide: boolean;
  exporting: boolean;
  downloaded: boolean;
  onDownload: () => Promise<void>;
};

export function WrappedSlideCard({
  slideId,
  report,
  periodLabel,
  isFinalSlide,
  exporting,
  downloaded,
  onDownload,
}: Props) {
  const heroTargets = useMemo(
    () => ({
      total_watches: report.total_watches,
      total_hours: report.total_hours,
      average_rating: report.average_rating,
      longest_streak_days: report.longest_streak_days,
    }),
    [
      report.total_watches,
      report.total_hours,
      report.average_rating,
      report.longest_streak_days,
    ],
  );
  const animatedHero = useAnimatedNumbers(heroTargets, 200);

  return (
    <>
      <div key={slideId} className="wrapped-slide-body wrapped-kinetic-enter">
      {slideId === "opening" && (
        <div className="wrapped-chapter-split">
          <div className="wrapped-chapter-col">
            <span className="wrapped-kicker">{periodLabel}</span>
            <h3 className="wrapped-hero-stat wrapped-hero-giant">
              {Math.round(animatedHero.total_watches)} Films
            </h3>
            <p className="wrapped-lead">
              {animatedHero.total_hours.toFixed(1)} hours watched across {report.unique_movies}{" "}
              unique movies ({report.total_rewatches} rewatches).
            </p>
            <WrappedOpeningGallery report={report} />
          </div>
          <div className="wrapped-stat-grid">
            <div className="wrapped-stat-box">
              <span className="muted">Average Rating</span>
              <strong>{animatedHero.average_rating.toFixed(2)} ★</strong>
            </div>
            <div className="wrapped-stat-box">
              <span className="muted">Longest Streak</span>
              <strong>{Math.round(animatedHero.longest_streak_days)} days</strong>
            </div>
            {report.peak_month && (
              <div className="wrapped-stat-box wrapped-stat-wide">
                <span className="muted">Peak Month</span>
                <strong>
                  {report.peak_month.month_name} ({report.peak_month.watch_count} watches)
                </strong>
              </div>
            )}
          </div>
        </div>
      )}

      {slideId === "genres" && (
        <div className="wrapped-chapter-split">
          <div className="wrapped-chapter-col">
            <span className="wrapped-kicker">Your Genre Aura</span>
            <h3 className="wrapped-hero-stat">{report.archetype.title}</h3>
            <p className="wrapped-lead">{report.archetype.tagline}</p>
            <div className="wrapped-genre-visuals">
              <WrappedGenreAuraSvg genres={report.genres} />
              <WrappedGenreTriptych posters={report.top_genre_posters} />
            </div>
          </div>
          <ul className="wrapped-rank-list">
            {report.genres.map((g, idx) => (
              <li
                key={g.genre_id}
                className="wrapped-rank-row"
                style={{ "--stagger-idx": idx } as React.CSSProperties}
              >
                <div className="wrapped-genre-row-left">
                  {g.representative_title && (
                    <PosterArtwork
                      posterUrl={g.representative_poster_url}
                      title={g.representative_title}
                      size="sm"
                    />
                  )}
                  <div className="wrapped-genre-row-text">
                    <span>
                      #{idx + 1} {g.genre_name}
                    </span>
                    {g.representative_title && (
                      <span className="muted" style={{ fontSize: "0.78rem" }}>
                        Led by {g.representative_title}
                      </span>
                    )}
                  </div>
                </div>
                <span className="rating-pill">
                  {g.watch_count} · {g.average_rating.toFixed(1)} ★
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {slideId === "credits" && (
        <div className="wrapped-chapter-split">
          <div className="wrapped-chapter-col">
            <span className="wrapped-kicker">Auteurs &amp; Stars</span>
            <h3 className="wrapped-hero-stat">
              {report.top_directors[0]?.name ?? report.top_cast[0]?.name ?? "Cinema Voices"}
            </h3>
            {report.top_cast.length > 0 && (
              <div>
                <h4 className="drawer-section-heading">Most Watched Cast</h4>
                <div className="wrapped-cast-grid">
                  {report.top_cast.map((actor, idx) => {
                    const sample = actor.sample_movies[0];
                    return (
                      <div
                        key={actor.name}
                        className={`wrapped-cast-card${idx === 0 ? " is-top-billed" : ""}`}
                        style={{ "--stagger-idx": idx } as React.CSSProperties}
                      >
                        {sample && (
                          <PosterArtwork
                            posterUrl={sample.poster_url}
                            title={sample.title}
                            size="sm"
                          />
                        )}
                        <div className="wrapped-bookend-meta">
                          <strong>{actor.name}</strong>
                          <span className="muted">
                            {actor.watch_count} {actor.watch_count === 1 ? "watch" : "watches"} ·{" "}
                            {actor.average_rating.toFixed(1)} ★
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          {report.top_directors.length > 0 && (
            <div className="wrapped-chapter-col">
              <h4 className="drawer-section-heading">Top Directors</h4>
              <ul className="wrapped-rank-list">
                {report.top_directors.map((d, idx) => (
                  <li
                    key={d.name}
                    className={`wrapped-rank-row wrapped-director-row${idx === 0 ? " is-top-billed" : ""}`}
                    style={{ "--stagger-idx": idx } as React.CSSProperties}
                  >
                    <div>
                      <strong>
                        {idx === 0 ? "★ " : ""}
                        {d.name}
                      </strong>
                      <div className="muted" style={{ fontSize: "0.8rem" }}>
                        {d.watch_count}x · {d.average_rating.toFixed(1)} ★
                      </div>
                    </div>
                    <WrappedDirectorPosterStack movies={d.sample_movies} rowIndex={idx} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {slideId === "eras" && (
        <div className="wrapped-chapter-split">
          <div className="wrapped-chapter-col">
            <span className="wrapped-kicker">Time Traveler &amp; Formats</span>
            {report.era_span ? (
              <h3 className="wrapped-hero-stat">
                {report.era_span.oldest_year} – {report.era_span.newest_year}
              </h3>
            ) : (
              <h3 className="wrapped-hero-stat">Deep Cuts</h3>
            )}
            <WrappedEraBookends era={report.era_span} />
            {report.world_passport && <WrappedWorldPassport passport={report.world_passport} />}
          </div>
          <WrappedEraTimeline report={report} />
        </div>
      )}

      {(slideId === "rhythm" ||
        slideId === "hits" ||
        slideId === "duds" ||
        slideId === "hot_takes" ||
        slideId === "crew") && <WrappedExtraChapterSlide slideId={slideId} report={report} />}

      {slideId === "podium" && (
        <div className="wrapped-showcase-center">
          <div className="wrapped-showcase-head">
            <span className="wrapped-kicker">Hall of Fame</span>
            <h3 className="wrapped-hero-stat">Top Rated Podium</h3>
          </div>
          <WrappedPodiumCollage podium={report.podium} />
        </div>
      )}
    </div>

    {isFinalSlide && (
      <div className={`wrapped-share-bar${slideId === "podium" ? " is-podium-share" : ""}`}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={exporting}
          onClick={() => void onDownload()}
        >
          {exporting ? (
            <LoadingSpinner size="sm" label="Rendering PNG..." inline />
          ) : (
            "Download Summary Card"
          )}
        </button>
        {downloaded && (
          <span className="badge" role="status">
            Summary card downloaded
          </span>
        )}
      </div>
    )}
    </>
  );
}
