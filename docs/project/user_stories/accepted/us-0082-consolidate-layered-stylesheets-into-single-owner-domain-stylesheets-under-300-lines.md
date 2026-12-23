---
id: '0082'
title: "Consolidate layered stylesheets into single-owner domain stylesheets under 300 lines"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-82"
governing_prd: "PRD-0009"
scenarios:
  - "All 17 layered stylesheets consolidate cleanly into 12 single-owner domain stylesheets under 300 lines each"
  - "Conflicting triptych transforms, self-overwriting pace-track heights, and duplicate frosted-glass blocks are unified"
  - "All Vitest suites and Playwright desktop/mobile WCAG AA checks pass identically after consolidation"
---

# US-0082 — Consolidate layered stylesheets into single-owner domain stylesheets under 300 lines

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** the 17 layered Milestone 8–13 CSS patch files consolidated into 12 cohesive single-owner domain stylesheets (`<300` lines each),
**So that** component styles are easy to find, transform/height overrides never fight across files, and there is a single `prefers-reduced-motion` policy.

## Acceptance Criteria

```gherkin
Scenario: All 17 layered stylesheets consolidate cleanly into 12 single-owner domain stylesheets under 300 lines each
  Given web/src/styles/ and imports in web/src/main.tsx
  When inspecting file structure and line counts
  Then each UI domain (tokens, app, navigation, drawer, modals, compact_list, backdrops, analytics, analytics_cards, wrapped, wrapped_chapters, motion/interactions) lives in a single-owner file under 300 lines

Scenario: Conflicting triptych transforms, self-overwriting pace-track heights, and duplicate frosted-glass blocks are unified
  Given Wrapped triptych fans, chapter atmospheres, frosted-glass cards, and Analytics pace-track rows
  When inspecting resolved cascade rules
  Then resting/keyframe transforms match, pace-track declares one canonical height, and redundant per-file reduced-motion blocks are removed

Scenario: All Vitest suites and Playwright desktop/mobile WCAG AA checks pass identically after consolidation
  Given the consolidated stylesheet bundle built via Vite
  When running vitest, vite build, ci_invariants.py, and Playwright E2E
  Then all tests, layout geometry assertions, and axe WCAG 2.1 AA checks pass cleanly
```
