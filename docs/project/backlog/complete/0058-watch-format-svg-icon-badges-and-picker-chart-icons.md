---
id: '0058'
title: "Replace raw watch format text badges with accessible House/Ticket/Airplane SVG icon badges and pair icons with labels in pickers, Analytics, and Wrapped"
status: Complete
completed: 2026-12-22
prs:
  - "#87"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0029
  - TASK-0038
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0058
---

# TASK-0058: Replace raw watch format text badges with accessible House/Ticket/Airplane SVG icon badges and pair icons with labels in pickers, Analytics, and Wrapped

## Summary
Replace raw `"home"`, `"theater"`, and `"airplane"` text pills with a shared, zero-dependency monochrome SVG icon system (`<400` lines/file, `0` new npm packages):

1. **Shared Zero-Dependency Format Icon & Badge Component (`web/src/components/WatchFormatIcon.tsx`)**:
   - Implement crisp `16×16` monochrome `stroke="currentColor"` (`strokeWidth="1.75"`, `aria-hidden="true"`, `focusable="false"`) inline vector SVGs:
     - `home` -> **House** roofline & walls silhouette (`label: "Home"`, `ariaLabel: "Watched at Home"`)
     - `theater` -> **Perforated Cinema Ticket** stub silhouette (`label: "Theater"`, `ariaLabel: "Watched in Theater"`, avoiding clash with the app's clapperboard logo)
     - `airplane` -> **Airplane** silhouette (`label: "Airplane"`, `ariaLabel: "Watched on Airplane"`)
   - Export `<WatchFormatIcon format={...} />` (decorative SVG for icon+text contexts) and `<WatchFormatBadge format={...} />` (compact `.badge.watch-format-badge` pill exposing `role="img"`, `aria-label`, focusable/hoverable CSS tooltip `data-tooltip={label}`, and `title={label}` fallback, styled with existing theme tokens).
2. **Icon-Only Badges on Watch Cards & Detail Views**:
   - Replace `{tile.watch_format && <span className="badge">{tile.watch_format}</span>}` in `web/src/components/MovieCardDetails.tsx` and `{w.watch_format && <span className="badge" ...>{w.watch_format}</span>}` in `web/src/components/MovieDetailDrawer.tsx` with `<WatchFormatBadge format={...} />` (and adopt in `CompactWatchRow.tsx` when `TASK-0055` lands).
3. **Self-Teaching Icon + Text Labels in Pickers & Charts**:
   - Render `<WatchFormatIcon format={...} />` alongside the capitalized label inside Add/Edit format picker chips (`web/src/components/WatchEnrichmentFields.tsx`), Analytics `Venue Formats` rows (`web/src/components/AnalyticsDeepDiveCards.tsx`), and Wrapped `Viewing Venues` rows (`web/src/components/WrappedStageVisuals.tsx`).
4. **Verification Scope**:
   - Update/add Vitest component specs (`WatchEnrichment.test.tsx` and badge/drawer tests) and Playwright E2E + `@axe-core/playwright` assertions to verify `role="img"` `aria-label`, SVG rendering, and Dark/Light WCAG contrast instead of raw lowercase `"home"` / `"theater"` / `"airplane"` `.badge` text.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit & component specs verifying format-to-icon/label mapping (`home`, `theater`, `airplane`), accessible `role="img"` + `aria-label` attributes, and Playwright E2E + `@axe-core/playwright` verification across feed cards, `MovieDetailDrawer`, pickers, Analytics, and Wrapped.

## Definition of Done
1. Detailed Feed cards and `MovieDetailDrawer` watch history rows render accessible **House**, **Perforated Cinema Ticket**, and **Airplane** `<WatchFormatBadge />` pills with hover/focus tooltips and zero raw lowercase text.
2. Add/Edit format picker chips, Analytics `Venue Formats`, and Wrapped `Viewing Venues` pair `<WatchFormatIcon />` alongside capitalized labels.
3. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
