---
id: '0123'
title: "Add bespoke Wrapped showcase choreography for 5-Star Hits, Rough Cuts, and Contrarian chapters"
status: Complete
prs:
  - "#188"
created: 2026-12-24
persona: Quinn
target_bc: web
dependencies:
  - TASK-0062
  - TASK-0107
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0123
---

# TASK-0123: Add bespoke Wrapped showcase choreography for 5-Star Hits, Rough Cuts, and Contrarian chapters

## Summary
Give Wrapped's three showcase chapters (`hits`, `duds`, `hot_takes`) bespoke, zero-scoot CSS/SVG choreography (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **5-Star Hits (`1A` — Constellation Ignition + Gold Foil Sheen)**:
   - Sequential `1 -> 5` SVG star ignition crest + count-up `five_star_count` and `hit_rate_pct`, anchored poster reveal (`opacity` + `scale(0.95 -> 1)`), one-pass diagonal gold foil sheen, and subtle `aria-hidden` floating gold motes.
2. **Rough Cuts (`2A + 2B` — Extinguishing Stars + Cutting-Room Color Drain + Stamp)**:
   - Sequential `5 -> 1` extinguishing star row leaving `1` crimson ember (`one_star`) or `2` embers (`tough_watches`), color-draining cutting-table poster angles (`±2deg`), timecode `wasted_hours` ticker, and spring `"ROUGH CUT"` / `"1 ★ CUT"` stamp.
3. **Contrarian (`3A + 3B` — Calibration Gauge + VS Clash + You vs TMDB Bars)**:
   - Center-zero horizontal calibration gauge sweeping to `mean_delta`, 3-beat `Biggest Champion` -> pulsing `"VS"` medallion -> `Toughest Hot Take` reveal, and dual animated You vs. TMDB mini comparison bars parsed via `parseHotTakeMetric` in `wrappedHelpers.ts`.
   - Extract `WrappedShowcaseChapters.tsx` so `WrappedExtraChapters.tsx` stays compact.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests (`WrappedShowcase.test.tsx`) verify `parseHotTakeMetric` and all three showcase chapter states (`hits`, `duds` in both modes, `hot_takes`); zero backend domain modules mutated.

## Definition of Done
1. `hits`, `duds`, and `hot_takes` render distinct animated SVG/CSS choreography with zero vertical scoot and full `prefers-reduced-motion` compliance.
2. All files stay `<400` lines (`<300` lines/CSS), `web/package-lock.json` is untouched, and Vitest, Playwright E2E, and SpecOps invariants pass.
