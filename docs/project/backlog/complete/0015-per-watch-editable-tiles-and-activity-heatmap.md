---
id: '0015'
title: "Per-watch inline-editable feed tiles & activity heatmap"
status: Complete
prs:
  - "#18"
created: 2026-12-20
persona: Sam
target_bc: web
dependencies:
  - TASK-0013
governing_adrs:
  - ADR-0017
  - ADR-0025
governing_prds:
  - PRD-0002
  - PRD-0003
governing_stories:
  - US-0018
  - US-0019
---

# TASK-0015: Per-watch inline-editable feed tiles & activity heatmap

## Summary
Expose `GET /api/v1/library/watches` returning paginated per-watch feed tiles (`WatchFeedPageDTO`), refactor `MovieCard` and `LibraryView` so every watch/rewatch renders as its own tile with inline star rating updates, inline watched-date editing, and two-step delete (removing `Log Rewatch` and `WatchHistoryModal`), and add a GitHub-style rolling-year `ActivityHeatmap` component to `AnalyticsView` backed by `GET /api/v1/analytics/activity`.

## Mutation & Property Scope
Backend `pytest` + `pytest-bdd`, Vitest (`web/src/__tests__/App.test.tsx`), and Playwright E2E + Axe WCAG 2.1 AA (`web/e2e/app.spec.ts`).

## Definition of Done
1. Logging a rewatch adds a second tile in the feed with `Rewatch #2` and no `Log Rewatch` button.
2. Inline star clicks and inline watched-date edits update only the targeted `WatchEvent`.
3. `AnalyticsView` renders the 53-week GitHub-style `ActivityHeatmap` with 0 WCAG 2.1 AA violations.
