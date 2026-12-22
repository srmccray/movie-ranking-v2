---
id: '0042'
title: "Analytics cinema deep-dive cards (decades, hot takes, poster auteurs, formats) & drawer cross-links"
status: Complete
prs:
  - "#69"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0023
  - TASK-0024
  - TASK-0040
  - TASK-0041
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0003
  - PRD-0009
  - PRD-0011
governing_stories:
  - US-0043
---

# TASK-0042: Analytics cinema deep-dive cards (decades, hot takes, poster auteurs, formats) & drawer cross-links

## Summary
Complete the Analytics Bento grid with the `M3`, `M4`, `M6`, and `M7` cinema deep-dive cards—Release Decades (`Volume` + `Avg ★` + Golden Decade badge), Critic Calibration Underrated Gem & Hot Take poster callouts, Venue Format (`Theater · Home · Airplane` share + avg `★`), Runtime Sweet-Spot (`<90m`–`150m+`), World Cinema `original_language` bar, Top Tags, and Poster-Anchored Top Directors, Most-Watched Cast & Most-Rewatched Films—plus in-place `<MovieDetailDrawer />` cross-linking when clicking any highlighted film or auteur poster.

## Scope & Modularity
- Split deep-dive cards into focused, `<400`-line components (`AnalyticsDeepDiveCards.tsx`, `AnalyticsPeopleCards.tsx`) sharing `web/src/styles/analytics.css` (`0` new npm packages).
- Reuse existing `<MovieDetailDrawer />` and `PosterArtwork` components without duplicating fetch or drawer state logic.

## Mutation & Property Scope
Frontend Vitest specs + Playwright E2E verifying drawer cross-links from Analytics poster highlights + `@axe-core/playwright` WCAG 2.1 AA checks.

## Definition of Done
1. Analytics renders dynamic Release Decades, Critic Calibration poster cards, Poster-Anchored Auteurs/Cast/Rewatches, and Format/Runtime/Language/Tags cards cleanly on desktop and mobile.
2. Clicking any highlighted film or anchor poster opens `<MovieDetailDrawer />` in place; all files stay `<400` lines and pass Vitest, Playwright E2E, and `@axe-core/playwright`.
