import { STANDOUT_ASPECTS, type StandoutAspectKey } from "../../constants";

interface Props {
  standoutAspects: StandoutAspectKey[];
  disabled?: boolean;
  onAspectsChange: (nextAspects: StandoutAspectKey[]) => void;
}

export function WatchStandoutAspectsControls({
  standoutAspects,
  disabled = false,
  onAspectsChange,
}: Props) {
  function toggleAspect(aspect: StandoutAspectKey) {
    if (standoutAspects.includes(aspect)) {
      onAspectsChange(standoutAspects.filter((a) => a !== aspect));
    } else {
      onAspectsChange([...standoutAspects, aspect]);
    }
  }

  return (
    <div className="enrichment-row">
      <span className="muted">What stood out:</span>
      <div className="format-chips" role="group" aria-label="What stood out">
        {STANDOUT_ASPECTS.map((aspect) => {
          const active = standoutAspects.includes(aspect.value);
          return (
            <button
              key={aspect.value}
              type="button"
              className={`btn btn-chip ${active ? "btn-active" : ""}`}
              aria-pressed={active}
              disabled={disabled}
              onClick={() => toggleAspect(aspect.value)}
            >
              {aspect.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
