---
id: '0159'
title: "Standalone Duel Arena and #1..#N Leaderboard view mode in Movies with Playwright E2E & WCAG AA verification"
status: Complete
prs:
  - "#265"
created: 2026-12-27
persona: Quinn
target_bc: web
dependencies:
  - TASK-0158
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0006
  - ADR-0017
  - ADR-0026
  - ADR-0030
governing_prds:
  - PRD-0016
governing_stories:
  - US-0159
---

# TASK-0159: Standalone Duel Arena and #1..#N Leaderboard view mode in Movies with Playwright E2E & WCAG AA verification

## Summary
Add a standalone `Rank` mode inside `Movies` keeping mobile bottom-nav cleanly at 4 tabs + CTA:

1. **Duel Arena & Leaderboard (`web/src/components/RankArenaView.tsx`, `LibraryToolbar.tsx`, `LibraryView.tsx`)**:
   - Side-by-side poster comparison cards (`Movie A` vs `Movie B` with year, director, half-star rating, `←` / `→` / `Skip` keyboard shortcuts).
   - Live `#1..#N` Leaderboard scoped by `All-Time`, `Release Year`, or `Genre` with accessible `Move Up` / `Move Down` / `Inspect` controls.
2. **E2E, WCAG AA Axe & Diataxis Docs**: Playwright E2E suite verifying duels, skips, leaderboard reordering, and `docs/` reference updates.

## Generative Property Invariants & Mutation Testing Scope
- Vitest + Playwright E2E + `@axe-core/playwright` + Diataxis `build-docs`.

## Definition of Done
1. Standalone `Rank` mode, Duel Arena, `#1..#N` Leaderboard, Playwright E2E, WCAG AA axe, and full preflight pass cleanly.
