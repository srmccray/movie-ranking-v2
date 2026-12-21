---
id: '0028'
title: "Spotify Wrapped story deck UI & taint-safe canvas share card"
status: Complete
prs:
  - "#38"
created: 2026-12-21
persona: Sam
target_bc: web
dependencies:
  - TASK-0022
  - TASK-0026
  - TASK-0027
governing_adrs:
  - ADR-0017
  - ADR-0022
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0032
---

# TASK-0028: Spotify Wrapped story deck UI & taint-safe canvas share card

## Summary
Wire the `Wrapped` navigation tab into desktop nav and mobile `<BottomNav />`, build modular `<YearInReviewView />`, `<WrappedSlideDeck />`, and `wrapped.css` (`<300` lines/file) for the 5-card `9:16` Spotify Wrapped–inspired story flow (year/`All-Time` pills, segmented progress bar, click/tap/swipe/arrow-key navigation, adaptive sparse-year slide rendering, and `prefers-reduced-motion` instant transitions), and build a taint-safe HTML5 `<canvas>` PNG summary card exporter (`web/src/utils/wrappedCanvas.ts`) that attempts `crossOrigin="anonymous"` poster preloading with automatic stylized typographic/gradient poster fallback so `"Download Summary Card"` never throws a CORS `SecurityError`.

## Mutation & Property Scope
Vitest unit tests on `web/src/utils/wrappedCanvas.ts` (including simulated CORS poster failure fallback) and `<WrappedSlideDeck />` keyboard navigation, plus Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA verification.

## Definition of Done
1. `Wrapped` view loads `GET /api/v1/analytics/wrapped` and navigates cleanly via click, tap, swipe, and arrow keys while adapting sparse years cleanly.
2. `"Download Summary Card"` exports a valid PNG locally via `<canvas>` with zero network calls and zero `SecurityError` taint failures.
3. `@axe-core/playwright` reports 0 serious or critical WCAG 2.1 AA violations on desktop and mobile viewports.
