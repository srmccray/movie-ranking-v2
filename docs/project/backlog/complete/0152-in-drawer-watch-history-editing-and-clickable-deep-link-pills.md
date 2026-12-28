---
id: '0152'
title: "In-drawer per-watch editing and clickable Director, Cast, Genre, Tag, Companion, and Recommender pills"
status: Complete
prs:
  - "#254"
created: 2026-12-27
persona: Quinn
target_bc: web
dependencies:
  - TASK-0151
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0017
  - ADR-0026
  - ADR-0030
governing_prds:
  - PRD-0014
governing_stories:
  - US-0152
---

# TASK-0152: In-drawer per-watch editing and clickable Director, Cast, Genre, Tag, Companion, and Recommender pills

## Summary
Make `MovieDetailDrawer` active rather than read-only:

1. **In-Drawer Per-Watch Editing (`MovieDetailSections.tsx`, `MovieDetailDrawer.tsx`)**: Expandable inline edit form (`rating`, `watched_at`, `has_exact_date`, `watch_format`, `watch_platform`, `standout_aspects`, `watched_with`, `notes`) and two-step `<ConfirmDeleteControl>` per watch row inside `Watch History`.
2. **Clickable Deep-Link Pills (`MovieDetailDrawer.tsx`, `MovieDetailSections.tsx`, `App.tsx`)**: Clicking `Director`, `Top Cast`, `Genre`, `#tag`, `👤 Watched with`, or `👤 Recommended by` closes the drawer and jumps to `Movies` or `Watchlist` pre-filtered to that item.

## Generative Property Invariants & Mutation Testing Scope
- Vitest + Playwright E2E WCAG AA checks.

## Definition of Done
1. Every watch row in `MovieDetailDrawer` edits/deletes in place and credit/person pills deep-link to filtered views.
2. Full preflight passes with all files `<400` lines.
