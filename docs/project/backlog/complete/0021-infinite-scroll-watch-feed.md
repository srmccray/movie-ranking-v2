---
id: '0021'
title: "Infinite scroll past movies feed"
status: Complete
prs:
  - "#31"
created: 2026-12-21
persona: Sam
target_bc: web
dependencies:
  - TASK-0020
governing_adrs:
  - ADR-0017
  - ADR-0022
  - ADR-0026
governing_prds:
  - PRD-0002
governing_stories:
  - US-0026
---

# TASK-0021: Infinite scroll past movies feed

## Summary
Replace manual `Previous` / `Next` pagination buttons in `web/src/components/LibraryView.tsx` with cumulative page state (`items` appended per page), a native `IntersectionObserver` bottom sentinel (`rootMargin: "300px"`), an inline loading spinner while appending, `"Showing X of Y"` progress indicator, a floating `"Back to top"` pill after scrolling past page 1, and an accessible keyboard `"Load more"` fallback button.

## Mutation & Property Scope
Vitest (`web/src/__tests__/App.test.tsx`) and Playwright E2E infinite scroll + sort reset tests (`web/e2e/app.spec.ts`).

## Definition of Done
1. Scrolling near the bottom sentinel automatically fetches and appends page `N+1` while preserving the active sort order.
2. Changing sort resets cleanly to page 1 of the newly selected sort without duplicate or stale tiles.
3. Manual `Previous` / `Next` buttons are removed and keyboard `"Load more"` + `"Back to top"` controls pass WCAG 2.1 AA checks.
