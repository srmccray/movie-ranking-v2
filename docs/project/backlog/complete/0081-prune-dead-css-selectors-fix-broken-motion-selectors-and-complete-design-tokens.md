---
id: '0081'
title: "Prune 17 dead CSS selectors, fix 4 broken motion.css targets, and complete tokens.css scales"
status: Complete
prs: ["#131"]
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0079
  - TASK-0080
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
governing_stories:
  - US-0081
---

# TASK-0081: Prune 17 dead CSS selectors, fix 4 broken motion.css targets, and complete tokens.css scales

## Summary
1. **Prune Dead Selectors & Tokens**: Remove 17 unused selectors (`.top-header`, `.inline-composer`, `.inline-selected-*`, `.inline-controls-row`, `.inline-submit-wrap`, `.card-grid`, `.modal-backdrop`, `.modal-panel`, `.skeleton` / `mr-shimmer`, `.loading-stack`, `.bell-col`, `.view-mode-btn`, `.star-btn.is-active`, `.analytics-bento-grid`, dead podium reduced-motion rule) + 3 unused tokens (`--accent-primary-hover`, `--ease-in-out-ui`, `--space-6`), plus clobbered `.top-nav-pill` color transition (`cinema.css`) and dead `.genre-radar-data` CSS transition (`analytics.css`).
2. **Fix 4 Broken `motion.css` Targets**: Retarget `.modal-card` -> `.log-watch-modal`, `.fav-toggle-btn` -> `.fav-btn`, `.chip, .pill, .token-pill` -> `.active-filter-pill`, and exclude `:not(.heatmap-empty):not(.heatmap-cell-zero)` on `.heatmap-cell:hover`.
3. **Complete `tokens.css` Scales**: Add semantic `--z-*` stacking tokens (resolving `.account-popover` vs `.drawer-backdrop` `z-index: 60` collision), `--radius-xs`/`--radius-pill`, `--accent-sky`, `--overlay-*`, and `--wrapped-*` surface/glow tokens, and standardize mobile bottom-sheet breakpoint (`<= 640px`).

## Definition of Done
1. Zero dead selectors or `var(--...)` token-check failures; `MotionSystem.test.tsx`, Vitest, and Playwright E2E/@axe-core pass cleanly.
