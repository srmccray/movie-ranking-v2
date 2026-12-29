import { useMemo, useState } from "react";
import type { ActivityDay, AnalyticsScope } from "../../api/client";

type Props = {
  activity: ActivityDay[];
  startDate: string;
  endDate: string;
  scope?: AnalyticsScope;
  selectedYear?: number | null;
  onSelectDay?: (dateStr: string, triggerEl: HTMLElement | null) => void;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function levelForCount(count: number): number {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  return 3;
}

function formatDay(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  return dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ActivityHeatmap({
  activity,
  startDate,
  endDate,
  scope = "all",
  selectedYear = null,
  onSelectDay,
}: Props) {
  const [activeDay, setActiveDay] = useState<{ date: string; count: number } | null>(null);

  const countMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of activity) {
      map.set(item.date, item.count);
    }
    return map;
  }, [activity]);

  const { weeks, monthLabels, totalWatches } = useMemo(() => {
    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    const cursor = new Date(start);
    cursor.setUTCDate(cursor.getUTCDate() - cursor.getUTCDay());

    const builtWeeks: { dateStr: string; count: number; month: number }[][] = [];
    let currentWeek: { dateStr: string; count: number; month: number }[] = [];

    while (cursor <= end || currentWeek.length > 0) {
      const dow = cursor.getUTCDay();
      if (dow === 0 && currentWeek.length > 0) {
        builtWeeks.push(currentWeek);
        currentWeek = [];
      }
      if (cursor >= start && cursor <= end) {
        const iso = cursor.toISOString().slice(0, 10);
        currentWeek.push({
          dateStr: iso,
          count: countMap.get(iso) ?? 0,
          month: cursor.getUTCMonth(),
        });
      } else {
        currentWeek.push({ dateStr: "", count: -1, month: -1 });
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      if (cursor > end && dow === 6) {
        if (currentWeek.length > 0) builtWeeks.push(currentWeek);
        break;
      }
    }

    const rawMonths: { month: string; weekIndex: number }[] = [];
    let lastMonth = -1;
    builtWeeks.forEach((week, weekIndex) => {
      const firstValid = week.find((d) => d.dateStr !== "");
      if (firstValid && firstValid.month !== lastMonth) {
        rawMonths.push({ month: MONTHS[firstValid.month], weekIndex });
        lastMonth = firstValid.month;
      }
    });
    const filteredMonths = rawMonths.filter((lbl, idx) => {
      const next = rawMonths[idx + 1];
      return !next || next.weekIndex - lbl.weekIndex >= 4;
    });

    const total = activity.reduce((acc, d) => acc + d.count, 0);
    return { weeks: builtWeeks, monthLabels: filteredMonths, totalWatches: total };
  }, [activity, countMap, startDate, endDate]);

  const scopeLabel =
    scope === "year" && selectedYear !== null && selectedYear !== undefined
      ? `in ${selectedYear}`
      : scope === "rolling_12m"
        ? "in the last 12 months"
        : "in the last year";

  return (
    <section className="card heatmap-card" aria-label="Viewing activity heatmap">
      <div className="inline-composer-header">
        <h2 className="card-title">Activity</h2>
        <span className="muted">
          {totalWatches} {totalWatches === 1 ? "watch" : "watches"} {scopeLabel}
        </span>
      </div>

      <div className="heatmap-scroll">
        <div className="heatmap-months" style={{ width: `calc(32px + ${weeks.length} * var(--heatmap-step))` }}>
          {monthLabels.map((lbl, idx) => (
            <span
              key={`${lbl.month}-${idx}`}
              className="heatmap-month-label"
              style={{ left: `calc(32px + ${lbl.weekIndex} * var(--heatmap-step))` }}
            >
              {lbl.month}
            </span>
          ))}
        </div>

        <div className="heatmap-body">
          <div className="heatmap-day-labels" aria-hidden="true">
            <span />
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
          </div>

          <div className="heatmap-grid" role="group" aria-label="Rolling year watch activity">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="heatmap-week">
                {week.map((day, dIdx) =>
                  day.count < 0 ? (
                    <span key={`${wIdx}-${dIdx}`} className="heatmap-cell heatmap-empty" />
                  ) : (
                    <button
                      key={day.dateStr}
                      type="button"
                      className={`heatmap-cell heatmap-level-${levelForCount(day.count)}${day.count === 0 ? " heatmap-cell-zero" : ""}`}
                      title={`${day.count} ${day.count === 1 ? "watch" : "watches"} on ${formatDay(day.dateStr)}`}
                      aria-label={`${day.count} ${day.count === 1 ? "watch" : "watches"} on ${formatDay(day.dateStr)}`}
                      onMouseEnter={() => setActiveDay({ date: day.dateStr, count: day.count })}
                      onFocus={() => setActiveDay({ date: day.dateStr, count: day.count })}
                      onMouseLeave={() => setActiveDay(null)}
                      onClick={(e) => {
                        if (day.count > 0 && onSelectDay) {
                          onSelectDay(day.dateStr, e.currentTarget);
                        }
                      }}
                    />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="heatmap-footer">
        <span className="muted" aria-live="polite">
          {activeDay
            ? `${activeDay.count} ${activeDay.count === 1 ? "watch" : "watches"} on ${formatDay(activeDay.date)}`
            : "Hover or focus a square to inspect daily watches"}
        </span>
        <div className="heatmap-legend" aria-hidden="true">
          <span className="muted">Less</span>
          <span className="heatmap-cell heatmap-level-0" />
          <span className="heatmap-cell heatmap-level-1" />
          <span className="heatmap-cell heatmap-level-2" />
          <span className="heatmap-cell heatmap-level-3" />
          <span className="muted">More</span>
        </div>
      </div>
    </section>
  );
}
