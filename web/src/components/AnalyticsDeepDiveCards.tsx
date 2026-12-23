import type { AnalyticsDashboardResponse, DrilldownKind } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";
import { WatchFormatIcon } from "./WatchFormatIcon";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
  section?: "all" | "left" | "right";
};

function formatLanguageName(code: string): string {
  try {
    const dn = new Intl.DisplayNames(["en"], { type: "language" });
    return dn.of(code) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

export function AnalyticsDeepDiveCards({
  dashboard,
  onInspectMovie,
  onDrilldown,
  section = "all",
}: Props) {
  const maxDecadeWatches = Math.max(1, ...dashboard.decades.map((d) => d.watches));
  const maxLangWatches = Math.max(1, ...dashboard.languages.map((l) => l.watches));
  const { underrated_gem: gem, hot_take: hot, consensus_favorite: consensus } =
    dashboard.critic_calibration;
  const cal = dashboard.critic_calibration;

  const leftCards = (
    <>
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
        <h2 className="card-title">Venue Formats &amp; Runtime</h2>
        {dashboard.formats.length > 0 && (
          <div className="weekday-bars format-bars" style={{ marginBottom: 12 }}>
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
    </>
  );

  const rightCards = (
    <>
      <div className="card">
        <div className="bento-card-head">
          <h2 className="card-title">Critic Calibration Callouts</h2>
          {cal.compared_count > 0 && (
            <span className="badge">{cal.compared_count} compared</span>
          )}
        </div>
        {cal.compared_count > 0 && (
          <>
            <div className="agreement-meter" aria-hidden="true">
              <div
                className="agreement-seg agreement-seg-higher"
                style={{ width: `${cal.higher_pct}%` }}
              />
              <div
                className="agreement-seg agreement-seg-aligned"
                style={{ width: `${cal.aligned_pct}%` }}
              />
              <div
                className="agreement-seg agreement-seg-lower"
                style={{ width: `${cal.lower_pct}%` }}
              />
            </div>
            <div className="agreement-legend muted">
              <span>Higher {cal.higher_pct.toFixed(0)}%</span>
              <span>Aligned {cal.aligned_pct.toFixed(0)}%</span>
              <span>Lower {cal.lower_pct.toFixed(0)}%</span>
            </div>
          </>
        )}
        {!gem && !hot && !consensus ? (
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
            {consensus && (
              <button
                type="button"
                className="deep-dive-poster-btn"
                aria-label={`Inspect consensus favorite ${consensus.title}`}
                onClick={(e) => onInspectMovie(consensus.movie_id, e.currentTarget)}
              >
                <PosterArtwork
                  posterUrl={consensus.poster_url}
                  title={consensus.title}
                  size="sm"
                />
                <div className="deep-dive-poster-meta">
                  <span className="badge">Consensus Favorite</span>
                  <strong>{consensus.title}</strong>
                  <span className="muted">
                    You {consensus.user_rating} ★ vs TMDB {consensus.tmdb_five_star.toFixed(1)} ★
                  </span>
                </div>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">World Cinema &amp; Top Tags</h2>
        {dashboard.languages.length > 0 ? (
          <div className="world-lang-bars">
            {dashboard.languages.map((l) => {
              const langName = formatLanguageName(l.language);
              return (
                <button
                  key={l.language}
                  type="button"
                  className="decade-row decade-row-btn"
                  aria-label={`Inspect ${l.language.toUpperCase()} (${langName}) language watches`}
                  onClick={(e) => onDrilldown("language", l.language, e.currentTarget)}
                >
                  <span className="decade-label world-lang-label">{langName}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.max(6, Math.round((l.watches / maxLangWatches) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="muted decade-meta">
                    {l.share_pct.toFixed(0)}% · {l.average_rating.toFixed(1)} ★
                  </span>
                </button>
              );
            })}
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
    </>
  );

  if (section === "left") return leftCards;
  if (section === "right") return rightCards;
  return (
    <div className="analytics-bento-grid">
      {leftCards}
      {rightCards}
    </div>
  );
}
