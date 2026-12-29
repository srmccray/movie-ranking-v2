import type { AnalyticsDashboardResponse, DrilldownKind } from "../../api/client";
import {
  apportionCalibrationPercentages,
  apportionSliceWholePercentages,
  apportionWholePercentages,
} from "../../utils/percentages";
import { AnalyticsBarRow, PosterCalloutButton } from "./AnalyticsPrimitives";
import { WatchFormatIcon } from "../library/WatchFormatIcon";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
  section: "left" | "right";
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
  section,
}: Props) {
  const maxDecadeWatches = Math.max(1, ...dashboard.decades.map((d) => d.watches));
  const maxLangWatches = Math.max(1, ...dashboard.languages.map((l) => l.watches));
  const { underrated_gem: gem, hot_take: hot, consensus_favorite: consensus } =
    dashboard.critic_calibration;
  const cal = dashboard.critic_calibration;
  const formatPcts = apportionWholePercentages(dashboard.formats.map((f) => f.watches));
  const [higherPct, alignedPct, lowerPct] = apportionCalibrationPercentages(
    cal.compared_count,
    cal.higher_pct,
    cal.aligned_pct,
    cal.lower_pct,
  );
  const langPcts = apportionSliceWholePercentages(
    dashboard.languages.map((l) => ({ count: l.watches, sharePct: l.share_pct })),
  );

  if (section === "left") {
    return (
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
                <AnalyticsBarRow
                  key={d.decade}
                  label={d.label}
                  fillPct={Math.round((d.watches / maxDecadeWatches) * 100)}
                  meta={`${d.watches} · ${d.average_rating.toFixed(1)} ★`}
                  ariaLabel={`Inspect ${d.label} films`}
                  onClick={(el) => onDrilldown("decade", String(d.decade), el)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Venue Formats &amp; Runtime</h2>
          {dashboard.formats.length > 0 && (
            <div className="weekday-bars format-bars" style={{ marginBottom: 12 }}>
              {dashboard.formats.map((f, idx) => (
                <AnalyticsBarRow
                  key={f.watch_format}
                  label={
                    <>
                      <WatchFormatIcon format={f.watch_format} />
                      <span style={{ textTransform: "capitalize" }}>{f.watch_format}</span>
                    </>
                  }
                  labelClassName="watch-format-inline"
                  fillPct={Math.max(4, f.share_pct)}
                  meta={`${formatPcts[idx]}% · ${f.average_rating.toFixed(1)} ★`}
                  ariaLabel={`Inspect ${f.watch_format} watches`}
                  onClick={
                    f.watches > 0 ? (el) => onDrilldown("format", f.watch_format, el) : undefined
                  }
                />
              ))}
            </div>
          )}
          <div className="weekday-bars">
            {dashboard.runtime_buckets.map((r) => (
              <AnalyticsBarRow
                key={r.label}
                label={r.label}
                fillPct={r.watches > 0 ? Math.max(4, r.share_pct) : 0}
                meta={r.watches}
                ariaLabel={`Inspect ${r.label} runtime watches`}
                onClick={r.watches > 0 ? (el) => onDrilldown("runtime", r.label, el) : undefined}
              />
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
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
              <div className="agreement-seg agreement-seg-higher" style={{ width: `${cal.higher_pct}%` }} />
              <div className="agreement-seg agreement-seg-aligned" style={{ width: `${cal.aligned_pct}%` }} />
              <div className="agreement-seg agreement-seg-lower" style={{ width: `${cal.lower_pct}%` }} />
            </div>
            <div className="agreement-legend muted">
              <span>Higher {higherPct}%</span>
              <span>Aligned {alignedPct}%</span>
              <span>Lower {lowerPct}%</span>
            </div>
          </>
        )}
        {!gem && !hot && !consensus ? (
          <p className="muted">Not enough TMDB score comparisons in this scope yet.</p>
        ) : (
          <div className="calibration-grid">
            {gem && (
              <PosterCalloutButton
                posterUrl={gem.poster_url}
                posterTitle={gem.title}
                badge={`Underrated Gem (+${gem.delta.toFixed(1)} ★)`}
                title={gem.title}
                meta={`You ${gem.user_rating} ★ vs TMDB ${gem.tmdb_five_star.toFixed(1)} ★`}
                ariaLabel={`Inspect underrated gem ${gem.title}`}
                onClick={(el) => onInspectMovie(gem.movie_id, el)}
              />
            )}
            {hot && (
              <PosterCalloutButton
                posterUrl={hot.poster_url}
                posterTitle={hot.title}
                badge={`Hot Take (${hot.delta.toFixed(1)} ★)`}
                title={hot.title}
                meta={`You ${hot.user_rating} ★ vs TMDB ${hot.tmdb_five_star.toFixed(1)} ★`}
                ariaLabel={`Inspect hot take ${hot.title}`}
                onClick={(el) => onInspectMovie(hot.movie_id, el)}
              />
            )}
            {consensus && (
              <PosterCalloutButton
                posterUrl={consensus.poster_url}
                posterTitle={consensus.title}
                badge="Consensus Favorite"
                title={consensus.title}
                meta={`You ${consensus.user_rating} ★ vs TMDB ${consensus.tmdb_five_star.toFixed(1)} ★`}
                ariaLabel={`Inspect consensus favorite ${consensus.title}`}
                onClick={(el) => onInspectMovie(consensus.movie_id, el)}
              />
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">World Cinema &amp; Top Tags</h2>
        {dashboard.languages.length > 0 ? (
          <div className="world-lang-bars">
            {dashboard.languages.map((l, idx) => {
              const langName = formatLanguageName(l.language);
              return (
                <AnalyticsBarRow
                  key={l.language}
                  label={langName}
                  labelClassName="world-lang-label"
                  fillPct={Math.max(6, Math.round((l.watches / maxLangWatches) * 100))}
                  meta={`${langPcts[idx]}% · ${l.average_rating.toFixed(1)} ★`}
                  ariaLabel={`Inspect ${l.language.toUpperCase()} (${langName}) language watches`}
                  onClick={(el) => onDrilldown("language", l.language, el)}
                />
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
}
