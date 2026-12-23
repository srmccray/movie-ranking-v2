import type { AnalyticsDashboardResponse, DrilldownKind } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";
import { WatchFormatIcon } from "./WatchFormatIcon";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
};

export function AnalyticsDeepDiveCards({ dashboard, onInspectMovie, onDrilldown }: Props) {
  const maxDecadeWatches = Math.max(1, ...dashboard.decades.map((d) => d.watches));
  const { underrated_gem: gem, hot_take: hot } = dashboard.critic_calibration;

  return (
    <div className="analytics-bento-grid">
      <div className="card">
        <div className="bento-card-head">
          <h2 className="card-title">Release Decades</h2>
          {dashboard.golden_decade && (
            <span className="badge">
              Golden Decade: {dashboard.golden_decade.label} (
              {dashboard.golden_decade.average_rating.toFixed(1)} ★)
            </span>
          )}
        </div>
        {dashboard.decades.length === 0 ? (
          <p className="muted">No release year metadata in this scope.</p>
        ) : (
          <div className="weekday-bars">
            {dashboard.decades.map((d) => (
              <button
                key={d.decade}
                type="button"
                className="decade-row decade-row-btn"
                aria-label={`Inspect ${d.label} films`}
                onClick={(e) => onDrilldown("decade", String(d.decade), e.currentTarget)}
              >
                <span className="decade-label">{d.label}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.round((d.watches / maxDecadeWatches) * 100)}%` }}
                  />
                </div>
                <span className="muted decade-meta">
                  {d.watches} · {d.average_rating.toFixed(1)} ★
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Critic Calibration Callouts</h2>
        {!gem && !hot ? (
          <p className="muted">Not enough TMDB score comparisons in this scope yet.</p>
        ) : (
          <div className="calibration-grid">
            {gem && (
              <button
                type="button"
                className="deep-dive-poster-btn"
                aria-label={`Inspect underrated gem ${gem.title}`}
                onClick={(e) => onInspectMovie(gem.movie_id, e.currentTarget)}
              >
                <PosterArtwork posterUrl={gem.poster_url} title={gem.title} size="sm" />
                <div className="deep-dive-poster-meta">
                  <span className="badge">Underrated Gem (+{gem.delta.toFixed(1)} ★)</span>
                  <strong>{gem.title}</strong>
                  <span className="muted">
                    You {gem.user_rating} ★ vs TMDB {gem.tmdb_five_star.toFixed(1)} ★
                  </span>
                </div>
              </button>
            )}
            {hot && (
              <button
                type="button"
                className="deep-dive-poster-btn"
                aria-label={`Inspect hot take ${hot.title}`}
                onClick={(e) => onInspectMovie(hot.movie_id, e.currentTarget)}
              >
                <PosterArtwork posterUrl={hot.poster_url} title={hot.title} size="sm" />
                <div className="deep-dive-poster-meta">
                  <span className="badge">Hot Take ({hot.delta.toFixed(1)} ★)</span>
                  <strong>{hot.title}</strong>
                  <span className="muted">
                    You {hot.user_rating} ★ vs TMDB {hot.tmdb_five_star.toFixed(1)} ★
                  </span>
                </div>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Venue Formats &amp; Runtime</h2>
        {dashboard.formats.length > 0 && (
          <div className="weekday-bars" style={{ marginBottom: 12 }}>
            {dashboard.formats.map((f) => {
              const rowContent = (
                <>
                  <span
                    className="decade-label watch-format-inline"
                    style={{ textTransform: "capitalize" }}
                  >
                    <WatchFormatIcon format={f.watch_format} />
                    <span>{f.watch_format}</span>
                  </span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.max(4, f.share_pct)}%` }} />
                  </div>
                  <span className="muted decade-meta">
                    {f.share_pct.toFixed(0)}% · {f.average_rating.toFixed(1)} ★
                  </span>
                </>
              );
              return f.watches > 0 ? (
                <button
                  key={f.watch_format}
                  type="button"
                  className="decade-row decade-row-btn"
                  aria-label={`Inspect ${f.watch_format} watches`}
                  onClick={(e) => onDrilldown("format", f.watch_format, e.currentTarget)}
                >
                  {rowContent}
                </button>
              ) : (
                <div key={f.watch_format} className="decade-row">
                  {rowContent}
                </div>
              );
            })}
          </div>
        )}
        <div className="weekday-bars">
          {dashboard.runtime_buckets.map((r) => {
            const rowContent = (
              <>
                <span className="decade-label">{r.label}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${r.watches > 0 ? Math.max(4, r.share_pct) : 0}%` }}
                  />
                </div>
                <span className="muted decade-meta">{r.watches}</span>
              </>
            );
            return r.watches > 0 ? (
              <button
                key={r.label}
                type="button"
                className="decade-row decade-row-btn"
                aria-label={`Inspect ${r.label} runtime watches`}
                onClick={(e) => onDrilldown("runtime", r.label, e.currentTarget)}
              >
                {rowContent}
              </button>
            ) : (
              <div key={r.label} className="decade-row">
                {rowContent}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">World Cinema &amp; Top Tags</h2>
        {dashboard.languages.length > 0 ? (
          <div className="header-actions" style={{ marginBottom: 12 }}>
            {dashboard.languages.map((l) => (
              <button
                key={l.language}
                type="button"
                className="badge tag-pill tag-pill-btn"
                aria-label={`Inspect ${l.language.toUpperCase()} language watches`}
                onClick={(e) => onDrilldown("language", l.language, e.currentTarget)}
              >
                {l.language.toUpperCase()} · {l.share_pct.toFixed(0)}%
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">No language metadata in this scope.</p>
        )}
        {dashboard.top_tags.length > 0 && (
          <div className="header-actions">
            {dashboard.top_tags.map((t) => (
              <button
                key={t.tag}
                type="button"
                className="badge tag-pill tag-pill-btn"
                aria-label={`Inspect #${t.tag} films`}
                onClick={(e) => onDrilldown("tag", t.tag, e.currentTarget)}
              >
                #{t.tag} ({t.watches})
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
