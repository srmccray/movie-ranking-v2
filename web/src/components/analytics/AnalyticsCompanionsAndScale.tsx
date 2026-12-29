import type { AnalyticsDashboardResponse, DrilldownKind } from "../../api/client";
import { apportionWholePercentages } from "../../utils/percentages";
import { AnalyticsBarRow, PosterCalloutButton } from "./AnalyticsPrimitives";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onInspectMovie: (movieId: string, triggerEl: HTMLElement | null) => void;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
};

export function AnalyticsCompanionsAndScale({ dashboard, onInspectMovie, onDrilldown }: Props) {
  const { companions: comp, budget_scale: scale } = dashboard;
  const [crewPct, soloPct] = apportionWholePercentages([comp.crew_watches, comp.solo_watches]);
  const maxTierWatches = Math.max(1, ...scale.tiers.map((t) => t.watches));
  const hasAnyBudget = scale.tiers.some((t) => t.watches > 0);

  return (
    <>
      <div className="card">
        <div className="bento-card-head">
          <h2 className="card-title">Viewing Companions</h2>
          {comp.solo_watches + comp.crew_watches > 0 && (
            <span className="badge">
              {crewPct}% Crew · {soloPct}% Solo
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
                <span className="badge companion-split-pill">Solo · 0</span>
              )}
              {comp.crew_watches > 0 ? (
                <button
                  type="button"
                  className="badge tag-pill-btn companion-split-pill"
                  aria-label={`Inspect With Crew watches (${comp.crew_watches})`}
                  onClick={(e) => onDrilldown("companion", "__crew__", e.currentTarget)}
                >
                  <span>
                    With Crew · {comp.crew_watches} ({comp.crew_avg_rating.toFixed(1)} ★)
                  </span>
                </button>
              ) : (
                <span className="badge companion-split-pill">With Crew · 0</span>
              )}
            </div>
            {comp.companions.length === 0 ? (
              <p className="muted">Tag companions on watches to rank your favorite crew.</p>
            ) : (
              <div className="calibration-grid">
                {comp.companions.map((person) => (
                  <PosterCalloutButton
                    key={person.name}
                    posterUrl={person.anchor_poster_url}
                    posterTitle={person.anchor_title}
                    title={person.name}
                    meta={`${person.watches} ${person.watches === 1 ? "watch" : "watches"} · ${person.average_rating.toFixed(1)} ★`}
                    subMeta={`Top: ${person.anchor_title}`}
                    ariaLabel={`Inspect films watched with ${person.name}`}
                    onClick={(el) => onDrilldown("companion", person.name, el)}
                  />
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
                return (
                  <AnalyticsBarRow
                    key={tier.tier_key}
                    label={
                      <>
                        <span>{tierName}</span>
                        {tierRange && <span className="budget-tier-range">{tierRange}</span>}
                      </>
                    }
                    labelClassName="budget-tier-label"
                    fillPct={
                      tier.watches > 0
                        ? Math.max(4, Math.round((tier.watches / maxTierWatches) * 100))
                        : 0
                    }
                    meta={`${tier.watches}${tier.watches > 0 ? ` · ${tier.average_rating.toFixed(1)} ★` : ""}`}
                    ariaLabel={`Inspect ${tier.label} films`}
                    onClick={
                      tier.watches > 0
                        ? (el) => onDrilldown("budget_tier", tier.tier_key, el)
                        : undefined
                    }
                  />
                );
              })}
            </div>
            {(scale.lowest_budget_gem || scale.biggest_box_office) && (
              <div className="calibration-grid">
                {scale.lowest_budget_gem && (
                  <PosterCalloutButton
                    posterUrl={scale.lowest_budget_gem.poster_url}
                    posterTitle={scale.lowest_budget_gem.title}
                    badge="Lowest-Budget Gem"
                    title={scale.lowest_budget_gem.title}
                    meta={`${scale.lowest_budget_gem.average_rating.toFixed(1)} ★ · ${scale.lowest_budget_gem.watches} ${scale.lowest_budget_gem.watches === 1 ? "watch" : "watches"}`}
                    ariaLabel={`Inspect lowest-budget gem ${scale.lowest_budget_gem.title}`}
                    onClick={(el) => onInspectMovie(scale.lowest_budget_gem!.movie_id, el)}
                  />
                )}
                {scale.biggest_box_office && (
                  <PosterCalloutButton
                    posterUrl={scale.biggest_box_office.poster_url}
                    posterTitle={scale.biggest_box_office.title}
                    badge="Biggest Box Office"
                    title={scale.biggest_box_office.title}
                    meta={`${scale.biggest_box_office.average_rating.toFixed(1)} ★ · ${scale.biggest_box_office.watches} ${scale.biggest_box_office.watches === 1 ? "watch" : "watches"}`}
                    ariaLabel={`Inspect biggest box office ${scale.biggest_box_office.title}`}
                    onClick={(el) => onInspectMovie(scale.biggest_box_office!.movie_id, el)}
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
