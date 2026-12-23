---
id: '0065'
title: "Add WCAG-compliant hover/active tokens across all button variants & interactive controls and differentiate Step-1 Delete vs Step-2 Confirm Delete with Escape dismiss"
status: Complete
completed: 2026-12-22
prs:
  - "#85"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0031
  - TASK-0038
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0065
---

# TASK-0065: Add WCAG-compliant hover/active tokens across all button variants & interactive controls and differentiate Step-1 Delete vs Step-2 Confirm Delete with Escape dismiss

## Summary
Eliminate missing `:hover` and `:active` states across all buttons and interactive controls (`<400` lines/file across TSX/TS/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Semantic Hover & Active Token Matrix (`web/src/styles/tokens.css`, `web/src/styles/interactions.css`, `web/src/styles/modals.css`, `web/src/main.tsx`)**:
   - Define Dark (`Obsidian Violet`) and Light (`Editorial Daylight`) hover/active tokens in `tokens.css` (`--btn-hover-bg`, `--btn-hover-border`, `--btn-active-hover-bg`, `--danger-ghost-hover-bg`, `--danger-ghost-hover-border`, `--danger-ghost-hover-text`, `--danger-hover-bg`, `--danger-hover-border`, `--accent-link-hover`, `--input-hover-border`) so `check_css_custom_properties` validates every token.
   - Keep `cinema.css` and `wrapped.css` `<400` lines by placing unified `@media (hover: hover) and (pointer: fine)` `:hover` rules and universal `:active` pressed color/surface rules in a dedicated `<400`-line `web/src/styles/interactions.css` (`TASK-0065` owns color/surface/border hover & active state tokens, while `TASK-0060` `motion.css` owns spatial `transform` motion):
     - `.btn:not(:disabled)` & `.btn-chip:not(:disabled)` (`Cancel`, `Close`, `Reset`, `Filters`, format/filter/view/theme chips)
     - `.btn-active:not(:disabled)` (selected chips/toggles)
     - `.btn-primary:not(:disabled)` (smooth hover transition + active press)
     - `.btn-ghost-danger:not(:disabled)` (Step-1 `Delete`: tinted crimson warning surface + crimson border/text instead of solid `--danger-bg`)
     - `.btn-danger:not(:disabled)` (Step-2 `Confirm Delete` & `Sign Out`: distinct `--danger-hover-bg` + `--danger-hover-border` highlight)
     - `.btn-link:not(:disabled)` (`Edit details`, `Watched YYYY-MM-DD`, `Choose different movie`, `Clear filters`: `--accent-link-hover` + `text-underline-offset: 3px`)
     - Secondary controls: `.filter-pill-remove`, `.top-bar-brand-btn`, `.bottom-nav-btn`, `.wrapped-progress-seg`, `.heatmap-cell:not(.heatmap-empty)`, and `.input:not(:disabled)` / `select.input:not(:disabled)` hover border highlight.
2. **Inline Delete Confirmation `Escape` Dismiss (`web/src/components/MovieCard.tsx`)**:
   - Attach a lightweight `keydown` (`Escape`) listener while `confirmDelete === true` (and `!saving`) on `MovieCard.tsx` to reset `confirmDelete` back to `false` (and adopt the same pattern in `CompactWatchRow.tsx` when `TASK-0055` lands).
3. **Verification Scope**:
   - Add Vitest component tests (`MovieCard` inline `Delete` -> `Confirm Delete` / `Cancel` + `Escape` dismiss) and Playwright E2E + `@axe-core/playwright` computed-style assertions verifying `:hover` shifts computed `backgroundColor` / `borderColor` / `color` across `.btn` (`Cancel`), `.btn-ghost-danger` (`Delete`), `.btn-danger` (`Confirm Delete`), and `.btn-link` (`Edit details`), with `0` WCAG 2.1 AA contrast violations in Dark and Light modes.

## Generative Property Invariants & Mutation Testing Scope
Vitest component specs verifying inline `Delete` -> `Confirm Delete` / `Cancel` state transitions and `Escape` key dismissal, plus Playwright E2E + `@axe-core/playwright` verification of Dark/Light `:hover` computed styles and contrast.

## Definition of Done
1. All button variants (`.btn`, `.btn-chip`, `.btn-active`, `.btn-primary`, `.btn-ghost-danger`, `.btn-danger`, `.btn-link`) and secondary interactive controls expose crisp, WCAG-compliant pointer hover and universal active states, with Step-1 `Delete` distinct from Step-2 `Confirm Delete` and `Escape` dismissal.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
