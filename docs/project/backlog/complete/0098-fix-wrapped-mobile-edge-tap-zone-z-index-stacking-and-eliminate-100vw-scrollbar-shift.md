---
id: '0098'
title: "Fix Wrapped mobile edge-tap zone z-index stacking and eliminate 100vw scrollbar horizontal shift"
status: Complete
prs:
  - "#147"
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0080
  - TASK-0082
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0098
---

# TASK-0098: Fix Wrapped mobile edge-tap zone z-index stacking and eliminate 100vw scrollbar horizontal shift

## Summary
Fix broken edge-tap slide navigation on mobile/tablet viewports and `100vw` scrollbar overhang in Wrapped (`<400` lines/file; `web/package-lock.json` untouched):

1. **Unblock Edge-Tap Navigation Without Extra Tab Stops (`WrappedDeckControls.tsx`, `wrapped.css`)**:
   - Currently `.wrapped-stage-inner` (`z-index: 2; width: 100%`) covers `.wrapped-tap-zone` (`z-index: 1`) on all viewports `<= 1180px`, blocking left/right edge taps on phones and tablets while injecting two invisible buttons into Tab order.
   - Route stage edge-tap pointer handling cleanly (above non-interactive content while yielding to interactive controls, with `tabIndex={-1}` / `aria-hidden="true"` or stage-level hit-testing) so mobile/tablet edge taps work reliably without polluting keyboard Tab order.
2. **Scrollbar-Safe Full-Bleed Stage (`wrapped.css`)**:
   - Replace `width: 100vw; margin-left: calc(50% - 50vw)` on `.wrapped-deck-shell` with scrollbar-safe full-bleed alignment (`100dvw` / container-relative breakout) so desktop scrollbars never shift Wrapped off-center.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Left/right edge taps advance/reverse Wrapped slides on 390px mobile, 768px tablet, and desktop without extra Tab stops or `100vw` horizontal overhang.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with `web/package-lock.json` untouched.
