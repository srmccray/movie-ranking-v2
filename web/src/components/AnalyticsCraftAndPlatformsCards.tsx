import type { AnalyticsDashboardResponse, DrilldownKind } from "../api/client";
import {
  apportionSliceWholePercentages,
  apportionWholePercentages,
} from "../utils/percentages";
import { AnalyticsBarRow } from "./AnalyticsPrimitives";

type Props = {
  dashboard: AnalyticsDashboardResponse;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
  section: "left" | "right";
};

export function AnalyticsCraftAndPlatformsCards({ dashboard, onDrilldown, section }: Props) {
  const platforms = dashboard.platforms ?? [];
  const aspects = dashboard.standout_aspects ?? [];

  if (section === "left") {
    const platformPcts = apportionSliceWholePercentages(
      platforms.map((p) => ({ count: p.watches, sharePct: p.share_pct })),
    );
    return (
      <div className="card">
        <div className="bento-card-head">
          <h2 className="card-title">Platforms &amp; Screenings</h2>
          {platforms.length > 0 && <span className="badge">{platforms.length} sources</span>}
        </div>
        {platforms.length === 0 ? (
          <p className="muted">Log a streaming service or theater format to compare platforms.</p>
        ) : (
          <div className="weekday-bars">
            {platforms.map((p, idx) => (
              <AnalyticsBarRow
                key={p.platform}
                label={p.platform}
                fillPct={Math.max(4, p.share_pct)}
                meta={`${platformPcts[idx]}% · ${p.average_rating.toFixed(1)} ★`}
                ariaLabel={`Inspect ${p.platform} platform watches`}
                onClick={(el) => onDrilldown("platform", p.platform, el)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const aspectPcts = apportionWholePercentages(aspects.map((a) => a.watches));
  return (
    <div className="card">
      <div className="bento-card-head">
        <h2 className="card-title">What Stood Out (Craft &amp; Vibes)</h2>
        {aspects.length > 0 && <span className="badge">{aspects.length} highlights</span>}
      </div>
      {aspects.length === 0 ? (
        <p className="muted">Tag what stood out on your watches to see your craft signature.</p>
      ) : (
        <div className="weekday-bars">
          {aspects.map((a, idx) => (
            <AnalyticsBarRow
              key={a.aspect}
              label={a.label}
              fillPct={Math.max(4, a.share_pct)}
              meta={`${aspectPcts[idx]}% · ${a.average_rating.toFixed(1)} ★`}
              ariaLabel={`Inspect ${a.label} standout watches`}
              onClick={(el) => onDrilldown("aspect", a.aspect, el)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
