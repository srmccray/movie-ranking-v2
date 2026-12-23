---
id: '0103'
title: "Fix CompactWatchRow saving spinner row wrap and enforce desktop single-line title truncation"
status: Complete
prs: ["#154"]
created: 2026-12-23
persona: Sam
target_bc: web
dependencies:
  - TASK-0094
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0010
governing_stories:
  - US-0103
---

# TASK-0103: Fix CompactWatchRow saving spinner row wrap and enforce desktop single-line title truncation

## Summary
Eliminate layout shifting and row wrapping when `CompactWatchRow` saves inline edits or enters `Confirm Delete` (`<400` lines/file; `<300` lines/CSS; `web/package-lock.json` untouched):

1. **Zero-Shift Icon-Only Spinner (`LoadingSpinner.tsx`, `CompactWatchRow.tsx`)**:
   - Add `hideLabel?: boolean` to `LoadingSpinner` (rendering `<span className="sr-only">{label}</span>` when true) and move `{busy && <LoadingSpinner size="sm" label="Saving..." inline hideLabel />}` from `.compact-row-controls` into `.compact-row-film`.
2. **Desktop Single-Line Row Stability (`compact_list.css`)**:
   - Enforce `@media (min-width: 860px)` `.compact-row-main { flex-wrap: nowrap; }`, `.compact-row-film { flex: 1 1 0%; min-width: 120px; }`, and `.compact-row-controls { flex-shrink: 0; }` so long titles truncate cleanly instead of wrapping controls.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E assertions verify behavioral invariants; zero backend domain modules mutated.

## Definition of Done
1. `CompactWatchRow` keeps `.compact-row-controls` aligned on a single line during `PATCH` saves and `Confirm Delete` on desktop (`>= 860px`) while announcing saving status to screen readers.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
