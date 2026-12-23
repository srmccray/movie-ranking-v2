---
id: '0063'
title: "Eliminate Analytics Bento grid gaps with 2-column vertical stacks and add Viewing Companions, Indie vs Blockbuster Budget Scale, and enriched Critic Calibration & World Cinema cards"
status: Complete
completed: 2026-12-22
prs:
  - "#90"
created: 2026-12-22
persona: Sam
target_bc: analytics
dependencies:
  - TASK-0045
  - TASK-0054
governing_adrs:
  - ADR-0007
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
governing_stories:
  - US-0063
---

# TASK-0063: Eliminate Analytics Bento grid gaps with 2-column vertical stacks and add Viewing Companions, Indie vs Blockbuster Budget Scale, and enriched Critic Calibration & World Cinema cards

## Summary
Eliminate row-locked Bento whitespace gaps and expand Analytics insights using persisted database metadata (`<400` lines/file across Python, TSX, and CSS; `0` DB migrations; `0` live TMDB calls; `0` new npm/Python packages):

1. **Pure Domain Analytics & Drilldown Extensions (`src/analytics/dashboard_companions_scale.py`, `src/analytics/dashboard_models.py`, `src/analytics/dashboard_sections.py`, `src/analytics/dashboard.py`, `src/analytics/dashboard_dtos.py`, `src/analytics/dashboard_router.py`, `src/analytics/drilldown_matchers.py`)**:
   - Extend `DashboardWatchSample` / `DrilldownWatchSample` and DB sample loaders to project existing persisted columns `WatchEventModel.watched_with`, `MovieModel.budget`, and `MovieModel.revenue`.
   - Keep every Python module `<400` lines by placing new pure computations & dataclasses in `src/analytics/dashboard_companions_scale.py` and extracting dashboard Pydantic DTOs + mapper into `src/analytics/dashboard_dtos.py`:
     - `CompanionAnalytics` (`solo_watches`, `crew_watches`, `solo_pct`, `crew_pct`, `solo_avg_rating`, `crew_avg_rating`, `companions: tuple[AnchoredPersonStat, ...]`).
     - `BudgetScaleAnalytics` (`tiers` across `Indie (<$15M)`, `Mid-Budget ($15M–$75M)`, `Tentpole ($75M–$150M)`, `Mega-Blockbuster ($150M+)` with `watches`, `share_pct`, `average_rating`, plus `lowest_budget_gem` and `biggest_box_office` poster callouts).
     - Extend `CriticCalibration` with `higher_pct`, `aligned_pct` (`|delta| <= 0.25`), `lower_pct`, and `consensus_favorite` (highest-rated watched film with `|delta| <= 0.5`).
     - Extend `LanguagePoint` with `average_rating: float`.
     - Extend `DrilldownKind` (`TASK-0054`) with `companion` (case-insensitive companion match or `"__solo__"` for solo watches, enabling `"Open in Movies →"` with `watched_with` filter for named companions) and `budget_tier` (`indie | mid | tentpole | mega`).
2. **Gap-Free Two-Column Balanced Bento Stacks & Frontend Cards (`AnalyticsView.tsx`, `AnalyticsCompanionsAndScale.tsx`, `AnalyticsDeepDiveCards.tsx`, `AnalyticsPeopleCards.tsx`, `web/src/styles/analytics_bento.css`)**:
   - Replace multi-row `align-items: start` voids below `ActivityHeatmap` with `.analytics-bento-columns` (`1fr` on `< 768px`, `repeat(2, minmax(0, 1fr))` on `>= 768px`) wrapping two balanced vertical `.analytics-bento-col` flex stacks (`gap: var(--space-4)`), eliminating dead vertical gaps and orphan half-row holes while keeping predictable DOM/`Tab` focus order.
   - Render `Viewing Companions` and `Indie vs. Blockbuster` in `<400`-line `web/src/components/AnalyticsCompanionsAndScale.tsx`, upgrade `Critic Calibration` with the Crowd Agreement Meter + `Consensus Favorite`, and upgrade `World Cinema` to full language names (`Intl.DisplayNames(['en'], { type: 'language' })`) with interactive horizontal share + average-rating bars (preserving `TASK-0054`'s `onDrilldown("language", ...)` accessible button contract), plus update `docs/reference/api-endpoints.md` for the new dashboard & drilldown fields.
3. **Verification, Property Testing & Mutation Scope**:
   - Add Hypothesis `@given(...)` property tests (`tests/test_analytics_companions_scale_properties.py`) verifying `solo_watches + crew_watches == total_watches`, `solo_pct + crew_pct` conservation (`100%` when `total_watches > 0`), budget tier partition disjointness & `[1, 5]` rating bounds, `higher_pct + aligned_pct + lower_pct` conservation, and `companion`/`budget_tier` drilldown scope parity; register `src/analytics/dashboard_companions_scale.py` in `pyproject.toml` `[tool.mutmut]` (`>=80%` kill score) and `check_ddd_purity`.
   - Update/add FastAPI `/api/v1/analytics/dashboard` & `/drilldown` tests, Vitest component specs, and Playwright E2E + `@axe-core/playwright` checks.

## Generative Property Invariants & Mutation Testing Scope
- **Hypothesis Properties (`tests/test_analytics_companions_scale_properties.py`)**: `solo_watches + crew_watches == total_watches`, `solo_pct + crew_pct` conservation, disjoint budget tier partitioning & `[1, 5]` rating bounds, `higher_pct + aligned_pct + lower_pct` conservation, and `companion`/`budget_tier` drilldown scope parity.
- **Mutation Scope**: `src/analytics/dashboard_companions_scale.py` (`>=80%` kill score under `mutmut`).

## Definition of Done
1. Analytics cards pack into two gap-free balanced vertical Bento columns on desktop (`1fr | 1fr`, 1 column on mobile) and expose Viewing Companions (`companion` flyout), Indie vs. Blockbuster Budget Scale (`budget_tier` flyout), enriched Critic Calibration, and full-name World Cinema bars.
2. All files stay `<400` lines and pass `pytest`, Hypothesis properties, `mutmut` (`>=80%`), Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
