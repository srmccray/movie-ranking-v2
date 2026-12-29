import type { WrappedResponse } from "../../api/client";
import { PosterArtwork } from "../common/PosterArtwork";

export function WrappedOpeningGallery({ report }: { report: WrappedResponse }) {
  const first = report.first_watch;
  const latest = report.latest_watch;
  const isSingle = Boolean(first && latest && first.movie_id === latest.movie_id && report.total_watches === 1);

  return (
    <div className="wrapped-opening-gallery">
      {first && (
        <div className="wrapped-bookend-pair">
          <div
            className="wrapped-bookend-card"
            style={{ "--stagger-idx": 0 } as React.CSSProperties}
          >
            <span className="wrapped-bookend-tag">{isSingle ? "Spotlight Watch" : "First Watch"}</span>
            <PosterArtwork posterUrl={first.poster_url} title={first.title} size="sm" />
            <div className="wrapped-bookend-meta">
              <strong>{first.title}</strong>
              <span className="muted">
                {first.watched_date} · {first.rating} ★
              </span>
            </div>
          </div>
          {!isSingle && latest && (
            <div
              className="wrapped-bookend-card"
              style={{ "--stagger-idx": 1 } as React.CSSProperties}
            >
              <span className="wrapped-bookend-tag">Latest Watch</span>
              <PosterArtwork posterUrl={latest.poster_url} title={latest.title} size="sm" />
              <div className="wrapped-bookend-meta">
                <strong>{latest.title}</strong>
                <span className="muted">
                  {latest.watched_date} · {latest.rating} ★
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {report.opening_posters.length > 0 && (
        <div className="wrapped-mosaic-strip" aria-hidden="true">
          {report.opening_posters.slice(0, 8).map((p, idx) => (
            <div
              key={p.movie_id}
              className="wrapped-mosaic-tile"
              style={{ "--stagger-idx": idx } as React.CSSProperties}
            >
              <PosterArtwork posterUrl={p.poster_url} title={p.title} size="sm" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function WrappedGenreTriptych({ posters }: { posters: WrappedResponse["top_genre_posters"] }) {
  if (posters.length === 0) return null;
  return (
    <div className="wrapped-triptych" aria-hidden="true">
      {posters.slice(0, 3).map((p, idx) => (
        <div key={p.movie_id} className={`wrapped-triptych-card is-pos-${idx}`}>
          <PosterArtwork posterUrl={p.poster_url} title={p.title} size="md" />
        </div>
      ))}
    </div>
  );
}

export function WrappedDirectorPosterStack({
  movies,
  rowIndex = 0,
}: {
  movies: WrappedResponse["top_directors"][number]["sample_movies"];
  rowIndex?: number;
}) {
  if (movies.length === 0) return null;
  return (
    <div
      className="wrapped-mini-stack"
      style={{ "--row-idx": rowIndex } as React.CSSProperties}
      aria-hidden="true"
    >
      {movies.slice(0, 3).map((m, idx) => (
        <div
          key={m.movie_id}
          className={`wrapped-mini-stack-item is-pos-${idx}`}
          style={{ "--card-idx": idx } as React.CSSProperties}
        >
          <PosterArtwork posterUrl={m.poster_url} title={m.title} size="sm" />
        </div>
      ))}
    </div>
  );
}

export function WrappedEraBookends({ era }: { era: WrappedResponse["era_span"] }) {
  if (!era) return null;
  return (
    <div className="wrapped-era-bookends">
      <div
        className="wrapped-era-bookend"
        style={{ "--stagger-idx": 0 } as React.CSSProperties}
      >
        <PosterArtwork posterUrl={era.oldest_poster_url} title={era.oldest_title} size="sm" />
        <div className="wrapped-bookend-meta">
          <span className="wrapped-bookend-tag">Oldest · {era.oldest_year}</span>
          <strong>{era.oldest_title}</strong>
        </div>
      </div>
      <div
        className="wrapped-era-bookend"
        style={{ "--stagger-idx": 1 } as React.CSSProperties}
      >
        <PosterArtwork posterUrl={era.newest_poster_url} title={era.newest_title} size="sm" />
        <div className="wrapped-bookend-meta">
          <span className="wrapped-bookend-tag">Newest · {era.newest_year}</span>
          <strong>{era.newest_title}</strong>
        </div>
      </div>
    </div>
  );
}
