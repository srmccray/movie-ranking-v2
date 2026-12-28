---
id: '0151'
title: "Platform chips, 8-chip standout palette, and undated toggle across Watch composer, cards, compact rows, and filters"
status: Complete
prs:
  - "#253"
created: 2026-12-27
persona: Quinn
target_bc: web
dependencies:
  - TASK-0150
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0017
  - ADR-0026
  - ADR-0030
governing_prds:
  - PRD-0014
governing_stories:
  - US-0151
---

# TASK-0151: Platform chips, 8-chip standout palette, and undated toggle across Watch composer, cards, compact rows, and filters

## Summary
Expose contextual platform chips, the 8-chip "What Stood Out?" palette, and the `"Seen previously (no exact date)"` toggle cleanly across the frontend:

1. **Contextual Platform Chips**: Under `Home` offer starter + vocabulary chips (`Netflix`, `Max`, `Prime`, `Criterion`, `Apple TV+`, `4K Disc`, etc.); under `Theater` offer (`IMAX`, `Dolby`, `70mm`, etc.) plus custom entry.
2. **Standout Craft Palette & Undated Toggle**: 1-tap 8-chip palette and `"Seen previously (no exact date)"` toggle in `LogWatchModal`, `MovieCard`, `CompactWatchRow`, `BulkWatchActionBar`, and `LibraryFilterFlyout`, displaying `Seen previously` instead of a synthetic date when `has_exact_date === false`.

## Generative Property Invariants & Mutation Testing Scope
- Vitest suites + Playwright E2E WCAG AA axe checks.

## Definition of Done
1. Users can capture, display, bulk-edit, and filter platforms, standout aspects, and undated backfills cleanly across all Movies views.
2. Full preflight passes with all files `<400` lines.
