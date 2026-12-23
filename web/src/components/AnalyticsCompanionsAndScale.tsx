import type { AnalyticsDashboardResponse, DrilldownKind } from "../api/client";
import { PosterArtwork } from "./PosterArtwork";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
};

export function AnalyticsCompanionsAndScale({ dashboard, onInspectMovie, onDrilldown }: Props) {
  const { companions: comp, budget_scale: scale } = dashboard;
  const maxTierWatches = Math.max(1, ...scale.tiers.map((t) => t.watches));
  const hasAnyBudget = scale.tiers.some((t) => t.watches > 0);

  return (
    <>
      <div className="card">
        <div className="bento-card-head">
          <h2 className="card-title">Viewing Companions</h2>
          {comp.solo_watches + comp.crew_watches > 0 && (
            <span className="badge">
              {comp.crew_pct.toFixed(0)}% Crew · {comp.solo_pct.toFixed(0)}% Solo
            </span>
          )}
        </div>
        {comp.solo_watches + comp.crew_watches === 0 ? (
          <p className="muted">No viewing companion data in this scope yet.</p>
        ) : (
          <>
            <div className="companion-split-row">
              {comp.solo_watches > 0 ? (
                <button
                  type="button"
                  className="badge tag-pill-btn companion-split-pill"
                  aria-label={`Inspect Solo watches (${comp.solo_watches})`}
                  onClick={(e) => onDrilldown("companion", "__solo__", e.currentTarget)}
                >
                  <span>
                    Solo · {comp.solo_watches} ({comp.solo_avg_rating.toFixed(1)} ★)
                  </span>
                </button>
              ) : (
                <span className="badge">Solo · 0</span>
              )}
              <span className="badge">
                With Crew · {comp.crew_watches} (
                {comp.crew_watches > 0 ? `${comp.crew_avg_rating.toFixed(1)} ★` : "—"})
              </span>
            </div>
            {comp.companions.length === 0 ? (
              <p className="muted">Tag companions on watches to rank your favorite crew.</p>
            ) : (
              <div className="calibration-grid">
                {comp.companions.map((person) => (
                  <button
                    key={person.name}
                    type="button"
                    className="deep-dive-poster-btn"
                    aria-label={`Inspect films watched with ${person.name}`}
                    onClick={(e) => onDrilldown("companion", person.name, e.currentTarget)}
                  >
                    <PosterArtwork
                      posterUrl={person.anchor_poster_url}
                      title={person.anchor_title}
                      size="sm"
                    />
                    <div className="deep-dive-poster-meta">
                      <strong>{person.name}</strong>
                      <span className="muted">
                        {person.watches} {person.watches === 1 ? "watch" : "watches"} ·{" "}
                        {person.average_rating.toFixed(1)} ★
                      </span>
                      <span className="muted">Top: {person.anchor_title}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Indie vs. Blockbuster</h2>
        {!hasAnyBudget ? (
          <p className="muted">No production budget metadata cached in this scope yet.</p>
        ) : (
          <>
            <div className="weekday-bars budget-tier-bars" style={{ marginBottom: 12 }}>
              {scale.tiers.map((tier) => {
                const match = /^(.+?)\s+\(([^)]+)\)$/.exec(tier.label);
                const tierName = match ? match[1] : tier.label;
                const tierRange = match ? match[2] : null;
                const rowContent = (
                  <>
                    <span className="decade-label budget-tier-label">
                      <span>{tierName}</span>
                      {tierRange && <span className="budget-tier-range">{tierRange}</span>}
                    </span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${tier.watches > 0 ? Math.max(4, Math.round((tier.watches / maxTierWatches) * 100)) : 0}%`,
                        }}
                      />
                    </div>
                    <span className="muted decade-meta">
                      {tier.watches}
                      {tier.watches > 0 ? ` · ${tier.average_rating.toFixed(1)} ★` : ""}
                    </span>
                  </>
                );
                return tier.watches > 0 ? (
                  <button
                    key={tier.tier_key}
                    type="button"
                    className="decade-row decade-row-btn"
                    aria-label={`Inspect ${tier.label} films`}
                    onClick={(e) => onDrilldown("budget_tier", tier.tier_key, e.currentTarget)}
                  >
                    {rowContent}
                  </button>
                ) : (
                  <div key={tier.tier_key} className="decade-row">
                    {rowContent}
                  </div>
                );
              })}
            </div>
            {(scale.lowest_budget_gem || scale.biggest_box_office) && (
              <div className="calibration-grid">
                {scale.lowest_budget_gem && (
                  <button
                    type="button"
                    className="deep-dive-poster-btn"
                    aria-label={`Inspect lowest-budget gem ${scale.lowest_budget_gem.title}`}
                    onClick={(e) =>
                      onInspectMovie(scale.lowest_budget_gem!.movie_id, e.currentTarget)
                    }
                  >
                    <PosterArtwork
                      posterUrl={scale.lowest_budget_gem.poster_url}
                      title={scale.lowest_budget_gem.title}
                      size="sm"
                    />
                    <div className="deep-dive-poster-meta">
                      <span className="badge">Lowest-Budget Gem</span>
                      <strong>{scale.lowest_budget_gem.title}</strong>
                      <span className="muted">
                        {scale.lowest_budget_gem.average_rating.toFixed(1)} ★ ·{" "}
                        {scale.lowest_budget_gem.watches}{" "}
                        {scale.lowest_budget_gem.watches === 1 ? "watch" : "watches"}
                      </span>
                    </div>
                  </button>
                )}
                {scale.biggest_box_office && (
                  <button
                    type="button"
                    className="deep-dive-poster-btn"
                    aria-label={`Inspect biggest box office ${scale.biggest_box_office.title}`}
                    onClick={(e) =>
                      onInspectMovie(scale.biggest_box_office!.movie_id, e.currentTarget)
                    }
                  >
                    <PosterArtwork
                      posterUrl={scale.biggest_box_office.poster_url}
                      title={scale.biggest_box_office.title}
                      size="sm"
                    />
                    <div className="deep-dive-poster-meta">
                      <span className="badge">Biggest Box Office</span>
                      <strong>{scale.biggest_box_office.title}</strong>
                      <span className="muted">
                        {scale.biggest_box_office.average_rating.toFixed(1)} ★ ·{" "}
                        {scale.biggest_box_office.watches}{" "}
                        {scale.biggest_box_office.watches === 1 ? "watch" : "watches"}
                      </span>
                    </div>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
