import type { WatchFilters } from "../api/client";

export type MissingDetailValue = NonNullable<WatchFilters["missing"]>;

export const MISSING_DETAIL_OPTIONS: ReadonlyArray<{
  value: MissingDetailValue;
  label: string;
}> = [
  { value: "format", label: "Missing format" },
  { value: "platform", label: "Missing platform" },
  { value: "companions", label: "Missing companions" },
  { value: "notes_or_aspects", label: "Missing notes/aspects" },
  { value: "undated_or_migrated", label: "Undated / Migrated" },
];

export const MISSING_DETAIL_LABELS: Record<MissingDetailValue, string> = {
  format: "Missing format",
  platform: "Missing platform",
  companions: "Missing companions",
  notes_or_aspects: "Missing notes/aspects",
  undated_or_migrated: "Undated / Migrated",
};

export function MissingDetailsFilterSection({
  value,
  onChange,
}: {
  value: WatchFilters["missing"];
  onChange: (next: WatchFilters["missing"]) => void;
}) {
  return (
    <div className="filter-modal-section">
      <span className="muted">Missing Details</span>
      <div className="filter-pill-grid" role="group" aria-label="Filter by missing details">
        <button
          type="button"
          className={`btn btn-chip ${value === undefined ? "btn-active" : ""}`}
          aria-pressed={value === undefined}
          onClick={() => onChange(undefined)}
        >
          All Watches
        </button>
        {MISSING_DETAIL_OPTIONS.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              className={`btn btn-chip ${active ? "btn-active" : ""}`}
              aria-pressed={active}
              onClick={() => onChange(active ? undefined : opt.value)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
