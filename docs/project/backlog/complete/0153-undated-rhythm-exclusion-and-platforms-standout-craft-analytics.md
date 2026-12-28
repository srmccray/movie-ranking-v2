---
id: '0153'
title: "Exclude undated backfills from rhythm/Wrapped and add Platforms & Standout Craft Analytics cards and drilldowns"
status: Complete
prs:
  - "#255"
created: 2026-12-27
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0150
  - TASK-0151
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
  - ADR-0026
  - ADR-0030
governing_prds:
  - PRD-0014
governing_stories:
  - US-0153
---

# TASK-0153: Exclude undated backfills from rhythm/Wrapped and add Platforms & Standout Craft Analytics cards and drilldowns

## Summary
Ensure undated historical backfills never distort timeline/streak analytics and surface new Platforms & Standout Craft insights:

1. **Undated Timeline Guard (`src/analytics/{domain,loader,dashboard,dimensions,wrapped}.py`)**:
   - Exclude `has_exact_date=False` watches from `activity_days`, `current_streak_days`, `longest_streak_days`, `monthly_pace`, `weekday_cadence`, and calendar-year `Wrapped` while including them in All-Time rating, genre, people, budget, platform, and standout craft breakdowns.
2. **Platforms & Standout Craft Bento Cards + Drilldowns (`src/analytics/dashboard_*`, `src/analytics/drilldown*`, `web/src/components/Analytics*.tsx`)**:
   - Add **Platforms & Screenings** and **What Stood Out (Craft & Vibes)** cards with average ratings, percentages, and clickable drilldowns.

## Generative Property Invariants & Mutation Testing Scope
- Analytics & drilldown domain modules verified with Hypothesis `@given` and `mutmut` (`>=80%` kill score).

## Definition of Done
1. Undated backfills leave streaks/heatmap/yearly Wrapped untouched while Platforms & Standout Craft Analytics and drilldowns pass preflight + `mutmut >=80%`.
