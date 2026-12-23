---
id: '0055'
title: "Add Pattern A Compact List view mode with 1-click stars/favorite, auto-saving inline date & format controls, and quick-expand enrichment row"
status: Complete
completed: 2026-12-22
prs:
  - "#95"
created: 2026-12-22
persona: Sam
target_bc: web
dependencies:
  - TASK-0026
  - TASK-0048
  - TASK-0057
  - TASK-0058
  - TASK-0065
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0010
  - PRD-0011
governing_stories:
  - US-0055
---

# TASK-0055: Add Pattern A Compact List view mode with 1-click stars/favorite, auto-saving inline date & format controls, and quick-expand enrichment row

## Summary
Add **Pattern A: Compact Quick-Edit List** as a third library view mode alongside **Detailed Feed** and **Poster Wall** (`<400` lines/file, `0` new npm dependencies):

1. **View Mode Switcher (`web/src/components/LibraryView.tsx`)**:
   - Extend `LibraryViewMode` from `"feed" | "wall"` to `"feed" | "list" | "wall"` (`Detailed Feed` | `Compact List` | `Poster Wall`), always defaulting to `"feed"` on page load (`0` `localStorage` persistence).
   - Preserve infinite-scroll `IntersectionObserver` pagination and loaded tiles when switching modes.
2. **Dense Inline-Editable Rows (`CompactWatchList.tsx`, `CompactWatchRow.tsx`, `web/src/styles/compact_list.css`)**:
   - Render `~52px` rows displaying:
     - `28×42` micro-poster + clickable Title `(Year)` + `Rewatch #N` badge (opening `MovieDetailDrawer`).
     - 1-click `1–5 ★` `StarRating` + `♥` Favorite toggle.
     - Auto-saving inline `<input type="date">` (`onChange` / `onBlur` commits immediately via `patchWatchOptimistically` without a separate `Save Date` button).
     - 1-click inline `watch_format` control (`Home` | `Theater` | `Airplane` | `—`) using the shared `TASK-0058` House / Perforated Cinema Ticket / Airplane format icon vocabulary (`<WatchFormatBadge />` / compact icon trigger) committing immediately via `patchWatchOptimistically`.
     - Compact `#tag` / `👤 companion` pill summary sorted via `sortPillsAlphabetically` (`TASK-0057`) + `+ / ✎` expand toggle opening an inline `<WatchEnrichmentFields />` editor (`TokenPillInput` quick-tap chips, `One & Done`, `Notes`) + 2-tap inline `Delete` with `Escape` dismiss (`TASK-0065`).
   - Adapt cleanly on `< 768px` mobile viewports as a 2-line stacked row with `>= 44px` interactive targets and zero horizontal overflow (`scrollWidth <= clientWidth`).

## Generative Property Invariants & Mutation Testing Scope
Vitest specs covering view-mode switching, zero-ceremony date/format/star/favorite optimistic patching, inline enrichment expand/save, and Playwright E2E + `@axe-core/playwright` Dark/Light & mobile (`390×844`) responsive checks.

## Definition of Done
1. `Detailed Feed | Compact List | Poster Wall` renders dense inline-editable rows with auto-saving date & format controls, inline enrichment expand, and defaults back to `Detailed Feed` on reload.
2. All files stay `<400` lines and pass Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants cleanly.
