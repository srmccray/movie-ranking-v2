---
id: '0125'
title: "Add Wrapped Auteurs marquee fanfare and Crew split-meter, co-pilot spotlight, and solo tag layout"
status: Complete
prs:
  - "#191"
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
  - US-0125
---

# TASK-0125: Add Wrapped Auteurs marquee fanfare and Crew split-meter, co-pilot spotlight, and solo tag layout

## Summary
Upgrade Wrapped chapters 7 (`credits`) and 8 (`crew`) with theatrical choreography and solo-tag layout resilience (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Auteurs & Stars (`credits`)**:
   - Highlight `#1` Director and `#1` Cast with `is-top-billed` gold marquee styling, slow row/card cascades (`~160ms` step), and pass `rowIndex` into `<WrappedDirectorPosterStack />` (`--row-idx`, `--card-idx` in `tokens.css`) so each director's 3-poster mini-stack fans (`±12deg`) *after* its row settles.
2. **Movie Crew & Tags (`crew`)**:
   - Render an animated dual-ended **Crew vs. Solo** horizontal split meter with `%` count-up, spotlight `top_companion` with `"Top Co-Pilot"` badge + `<WrappedDirectorPosterStack />` sample posters, stagger companion cards (`--stagger-idx`), pop `#tag` pills sequentially with `--ease-spring`, and switch to a centered showcase layout when `companions.length === 0`.

## Generative Property Invariants & Mutation Testing Scope
Vitest component tests (`WrappedView.test.tsx`) verify marquee billing, deferred `--row-idx` poster stacks, Crew/Solo split meter, and solo-only centered fallback; zero backend domain modules mutated.

## Definition of Done
1. `credits` fans each director's filmography after its row lands and spotlights `#1` talent; `crew` renders the split meter, Top Co-Pilot, and balanced solo-tag fallback.
2. All files stay `<400` lines (`<300` lines/CSS), `web/package-lock.json` is untouched, and Vitest, Playwright E2E, and SpecOps invariants pass.
