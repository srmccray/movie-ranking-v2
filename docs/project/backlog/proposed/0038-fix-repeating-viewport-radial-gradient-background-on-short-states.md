---
id: '0038'
title: "Fix repeating radial-gradient background banding on loading and short-height states"
status: Proposed
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0026
governing_adrs:
  - ADR-0017
governing_prds:
  - PRD-0009
governing_stories:
  - US-0041
---

# TASK-0038: Fix repeating radial-gradient background banding on loading and short-height states

## Root Cause
In `web/src/styles/tokens.css`, `body` sets `background: radial-gradient(circle at top, #141a29 0%, var(--bg-canvas) 52%);` with no `min-height: 100dvh`, no `background-repeat: no-repeat`, and `html` having no explicit `background-color: var(--bg-canvas)`. Under CSS background propagation, whenever `body` is shorter than the viewport (~160–220px during loading spinners, error banners, empty states, or the sign-in screen), the browser propagates `body`'s background onto the viewport canvas and tiles (`repeat-y`) the `~200px` radial gradient vertically 5–6 times down the page—producing horizontal glowing band seams.

## Proposed Fix
In `web/src/styles/tokens.css`:
- Set `html { background-color: var(--bg-canvas); min-height: 100%; }`
- Set `body { min-height: 100dvh; background-color: var(--bg-canvas); background-image: radial-gradient(ellipse 80% 480px at 50% 0%, #141a29 0%, transparent 72%); background-repeat: no-repeat; }`

## Mutation & Property Scope
Frontend Vitest and Playwright E2E checks verifying `background-repeat: no-repeat`, `min-height >= 100dvh` / full-viewport `body` coverage on short-height loading/error/sign-in viewports, plus `@axe-core/playwright` contrast checks.

## Definition of Done
1. `html` and `body` in `web/src/styles/tokens.css` eliminate vertical radial-gradient tiling on all short-height states (loading, error banner, empty states, sign-in).
2. Playwright E2E verifies full-viewport coverage and `background-repeat: no-repeat`, with 0 serious or critical `@axe-core/playwright` violations.
