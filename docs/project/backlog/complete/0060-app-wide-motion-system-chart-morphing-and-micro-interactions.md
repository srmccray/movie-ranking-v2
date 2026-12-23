---
id: '0060'
title: "Implement zero-dependency app-wide motion system across navigation/views, flyouts/modals/push-pop, 0fr->1fr inline accordions & search menus, 60fps SVG chart morphing, and tactile micro-interactions"
status: Complete
prs:
  - "#101"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0053
  - TASK-0054
  - TASK-0055
  - TASK-0056
  - TASK-0063
  - TASK-0064
  - TASK-0065
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0060
---

# TASK-0060: Implement zero-dependency app-wide motion system across navigation/views, flyouts/modals/push-pop, 0fr->1fr inline accordions & search menus, 60fps SVG chart morphing, and tactile micro-interactions

## Summary
Build a unified, zero-dependency `60fps` motion system across the entire web application (`<400` lines/file across TSX/TS/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Motion Tokens, Contrast-Safe Primitives & `prefers-reduced-motion` Foundation (`tokens.css`, `motion.css`, `main.tsx`, `useAnimatedNumbers.ts`)**:
   - Define semantic motion tokens in `web/src/styles/tokens.css` (`--duration-micro: 120ms`, `--duration-ui: 190ms`, `--duration-chart: 260ms`, `--ease-out-ui: cubic-bezier(0.22, 1, 0.36, 1)`, `--ease-in-out-ui: cubic-bezier(0.45, 0, 0.55, 1)`) so `check_css_custom_properties` validates every `var(--...)` usage.
   - House reusable keyframes, accordion/overlay transitions, tactile micro-interactions, and global `@media (prefers-reduced-motion: reduce)` neutralization in a dedicated `<400`-line `web/src/styles/motion.css`, keeping foreground text containers at `opacity: 1` during spatial transitions to avoid `@axe-core/playwright` contrast dips.
2. **Navigation & View-Mode Transitions (`App.tsx`, `TopNavBar.tsx`, `LibraryView.tsx`)**:
   - Animate active indicators across `Movies | Analytics | Wrapped`, `Detailed Feed | Compact List | Poster Wall`, and segmented toggles, paired with a fast `180ms ease-out` `translateY(6px) -> 0` stage settle on page/view changes.
3. **Flyouts, In-Drawer Push/Pop, Modals & Popovers (`AnalyticsDrilldownDrawer.tsx`, `MovieDetailDrawer.tsx`, `LogWatchModal.tsx`, `LibraryFilterModal.tsx`, `TopNavBar.tsx`, `BulkWatchActionBar.tsx`)**:
   - Slide `.drawer-panel` from the right on desktop (`translateX(24px) -> 0`, `220ms`) and up as a bottom sheet on mobile (`<= 640px`).
   - Add directional push/pop depth inside `AnalyticsDrilldownDrawer` (`+14px -> 0` on movie inspect, `-14px -> 0` on `← Back`).
   - Animate `LogWatchModal`, `LibraryFilterModal`, sticky `BulkWatchActionBar`, and `AccountPopover` (`transform-origin: top right`, `scale(0.96) -> 1`).
4. **Smooth `0fr -> 1fr` Inline Accordions, Search Autocomplete & Banners (`MovieCardDetails.tsx`, `LogWatchModal.tsx`, `CompactWatchRow.tsx`, `MovieAutocomplete.tsx`, `TokenPillInput.tsx`, `LibraryView.tsx`)**:
   - Wrap inline enrichment editors inside `display: grid; grid-template-rows: 0fr -> 1fr` (`overflow: hidden`, `inert` when collapsed) so `+ Details` / `Edit details` / `+ Add details` expand smoothly (`200ms`) without layout jumps.
   - Unfurl `MovieAutocomplete` `.autocomplete-list`, `TokenPillInput` `.token-suggestions-list`, and `"Tonight's Rewatch Pick"` from `transform-origin: top`.
5. **60fps SVG Chart & KPI Morphing (`useAnimatedNumbers.ts`, `GenreRadarChart.tsx`, `AnalyticsRhythmAndBellCurve.tsx`, `AnalyticsView.tsx`, `ActivityHeatmap.tsx`)**:
   - Implement a zero-dependency `requestAnimationFrame` interpolation hook (`useAnimatedNumbers`, snapping immediately under `prefers-reduced-motion: reduce`) to morph `GenreRadarChart` `<polygon points>` + `<circle cx cy>` vertices between **Watch Count ↔ Average Rating**, and morph **Rating Bell Curve** paths + Hero KPI `tabular-nums` values across time scopes.
   - Add smooth `260ms` transitions on `.bar-fill`, `.bell-fill`, `.pace-fill`, and `.wrapped-format-fill`, plus `scale(1.25)` hover/focus elevation on `ActivityHeatmap` cells.
6. **Tactile Micro-Interactions (`StarRating.tsx`, `WatchEnrichmentFields.tsx`, `motion.css`)**:
   - Own spatial `transform` motion (distinct from `TASK-0065` `interactions.css`, which owns color/surface/border hover & active tokens): add `:active` press (`scale(0.97)`, `120ms`) on enabled buttons, hover lift + selection pop (`scale(1.22)`) on `StarRating` and `♥ Favorite`, and crisp pop-in (`scale(0.92) -> 1`) on added filter/tag/companion pills.
7. **Verification Scope**:
   - Add Vitest unit specs for `useAnimatedNumbers` (interpolation convergence + reduced-motion snap), inline accordion `aria-expanded` / visibility, and `GenreRadarChart` metric morphing, plus Playwright E2E + `@axe-core/playwright` verification across page switches, flyout push/pop, inline details expand, radar toggle, and reduced-motion emulation.

## Generative Property Invariants & Mutation Testing Scope
Vitest specs verifying `useAnimatedNumbers` monotonic `0 -> target` convergence and immediate snap under `prefers-reduced-motion: reduce`, plus Playwright E2E & `@axe-core/playwright` verification with contrast-safe transitions.

## Definition of Done
1. Navigation/view switches, flyouts/in-drawer push-pop, modals/popovers, `0fr -> 1fr` inline accordions, search/pill menus, SVG radar/bell/bar chart & KPI morphs, and star/favorite/button micro-interactions all animate smoothly at `60fps` and honor `prefers-reduced-motion: reduce`.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
