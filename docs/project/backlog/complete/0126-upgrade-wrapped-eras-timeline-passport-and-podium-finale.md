---
id: '0126'
title: "Upgrade Wrapped Eras chrono-timeline and World Passport stamps and add Hall of Fame podium countdown finale"
status: Complete
prs:
  - "#192"
created: 2026-12-24
persona: Quinn
target_bc: web
dependencies:
  - TASK-0049
  - TASK-0061
  - TASK-0107
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0126
---

# TASK-0126: Upgrade Wrapped Eras chrono-timeline and World Passport stamps and add Hall of Fame podium countdown finale

## Summary
Upgrade Wrapped's final two chapters (`eras` and `podium`) with non-distorting SVG line drawing, integrated World Passport stamps, and a theatrical `#3 -> #2 -> #1` podium countdown (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Eras & World Passport (`eras`)**:
   - Move `<WrappedWorldPassport />` inside the left column of `eras`, format ISO codes via `Intl.DisplayNames(["en"], { type: "language" })` (`formatLanguageDisplayName`), add an animated `International %` meter, and stagger passport stamp pills.
   - Replace `scaleX` on `WrappedEraTimeline`'s `<svg>` with a non-distorting `pathLength="1"` `stroke-dashoffset` line draw + span badge, and stagger `Viewing Venues` format bars (`--stagger-idx`).
2. **Hall of Fame Finale (`podium`)**:
   - Stage `#3` (`220ms`) -> `#2` (`720ms`) -> `#1` (`1280ms`) countdown with rising metallic Bronze, Silver, and Cinema Gold pedestals (`@keyframes wrapped-pedestal-grow`, preserving `wrapped-podium-rise` `scaleY(0.92)`), `#1` crown crest + SVG radial starburst + diagonal gold foil sheen + `{watch_count}×` pill, and center `.wrapped-share-bar` fading in after `#1`.

## Generative Property Invariants & Mutation Testing Scope
Vitest component tests (`WrappedView.test.tsx`, `MotionSystem.test.tsx`) verify integrated World Passport language formatting, non-distorting timeline SVG, podium Bronze/Silver/Gold countdown, and centered share bar; zero backend domain modules mutated.

## Definition of Done
1. `eras` integrates readable World Passport stamps and draws a crisp non-distorting timeline; `podium` executes the `#3 -> #2 -> #1` countdown finale with centered Share CTA.
2. All files stay `<400` lines (`<300` lines/CSS), `web/package-lock.json` is untouched, and Vitest, Playwright E2E, and SpecOps invariants pass.
