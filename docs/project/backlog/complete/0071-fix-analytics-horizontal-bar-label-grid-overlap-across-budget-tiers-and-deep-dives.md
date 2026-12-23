---
id: '0071'
title: "Fix Analytics horizontal bar label overlap via --bar-label-col grid track sizing and stacked Indie vs. Blockbuster tier labels"
status: Complete
prs:
  - "#116"
created: 2026-12-22
persona: Sam
target_bc: web
dependencies:
  - TASK-0063
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
governing_stories:
  - US-0071
---

# TASK-0071: Fix Analytics horizontal bar label overlap via `--bar-label-col` grid track sizing and stacked Indie vs. Blockbuster tier labels

## Summary
Eliminate horizontal bar label/track overlap across Analytics Bento cards by parameterizing the `.decade-row` CSS Grid label column track (`<400` lines/file across TSX/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Grid Track Token & Cleanup (`tokens.css`, `analytics_bento.css`, `analytics_columns.css`)**:
   - Declare `--bar-label-col: 84px;` in `:root` (satisfying `tests/test_ci_css_invariants.py`).
   - Update `.decade-row` from hardcoded `76px 1fr auto` to `var(--bar-label-col) 1fr auto` and remove child fixed-pixel `width: 104px` on `.world-lang-label` (keeping `min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` inside the track).
2. **Per-Card Track Sizing & Stacked Tier Labels (`AnalyticsCompanionsAndScale.tsx`, `AnalyticsDeepDiveCards.tsx`)**:
   - Remove inline `style={{ width: 148 }}` from `Indie vs. Blockbuster` `.decade-label` and apply `--bar-label-col: minmax(128px, 148px)` on the container alongside crisp stacked tier title + muted range (`Indie` / `<$15M`, `Mid-Budget` / `$15M–$75M`, `Tentpole` / `$75M–$150M`, `Mega-Blockbuster` / `$150M+`).
   - Set `--bar-label-col` cleanly for `World Cinema` (`112px`), `Venue Formats` (`96px`), and `Release Decades` / `Runtime` (`84px`).
3. **Verification Scope**:
   - Update/add Vitest + Playwright geometry assertions verifying `labelRect.right <= barTrackRect.left` across every Analytics horizontal bar row on desktop (`1440px`) and mobile (`390px`), plus `@axe-core/playwright` and SpecOps invariants.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit, component, and Playwright E2E/@axe-core/playwright assertions verify behavioral invariants and WCAG 2.1 AA compliance (zero backend domain changes required).

## Definition of Done
1. Zero text/bar overlap exists in `Indie vs. Blockbuster`, `World Cinema`, `Venue Formats`, `Runtime`, or `Release Decades` across desktop and mobile viewports.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
