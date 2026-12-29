import type { AnalyticsDashboardResponse, DrilldownKind } from "../../api/client";
import { apportionWholePercentages } from "../../utils/percentages";
import { AnalyticsBarRow } from "./AnalyticsPrimitives";

interface Props {
  dashboard: AnalyticsDashboardResponse;
  onDrilldown: (kind: DrilldownKind, value: string, triggerEl: HTMLElement | null) => void;
}

export function AnalyticsStandoutCraftCard({ dashboard, onDrilldown }: Props) {
  const aspects = dashboard.standout_aspects ?? [];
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
