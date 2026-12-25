---
id: '0121'
title: "Animate Wrapped Viewing Rhythm weekday bars sequentially with synced count reveals"
status: Complete
prs:
  - "#186"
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
  - US-0121
---

# TASK-0121: Animate Wrapped Viewing Rhythm weekday bars sequentially with synced count reveals

## Summary
Animate the Wrapped Viewing Rhythm (`slideId === "rhythm"`) weekday columns sequentially from Monday through Sunday (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Non-Zero Weekday Step Indexing (`WrappedExtraChapters.tsx`, `tokens.css`)**:
   - Define `--wd-step-idx: 0;` in `tokens.css`.
   - Assign sequential `--wd-step-idx` values across non-zero `weekday_counts` columns (`is-active`) so empty weekdays do not introduce dead pauses.
2. **Sequential Bar Fill & Count Reveal (`motion.css`)**:
   - Animate `.wrapped-wd-col.is-active .wrapped-wd-fill` via `mr-bar-grow-y` (`220ms`, `140ms + var(--wd-step-idx) * 190ms` delay) and `.wrapped-wd-col.is-active .wrapped-wd-count` via `wrapped-reveal` (`180ms`, `220ms + var(--wd-step-idx) * 190ms` delay).
   - Pause both under `.wrapped-story-card[data-story-paused="true"]` and respect `prefers-reduced-motion: reduce`.

## Generative Property Invariants & Mutation Testing Scope
Vitest component tests (`WrappedView.test.tsx`, `MotionSystem.test.tsx`) and Playwright E2E + `@axe-core/playwright` verify sequential step indexing, CSS rules, and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Active Viewing Rhythm weekday bars fill sequentially `Mon` -> `Sun` with synced count reveals, and zero-count weekdays stay flat.
2. All files stay `<400` lines (`<300` lines/CSS), `web/package-lock.json` is untouched, and Vitest, Playwright E2E, and SpecOps invariants pass.
