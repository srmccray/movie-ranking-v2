---
id: '0081'
title: "Prune dead CSS selectors, fix broken motion targets, and complete design token scales"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-81"
governing_prd: "PRD-0009"
scenarios:
  - "All 17 dead CSS selectors and 3 unused custom properties are removed without visual regression"
  - "Motion selectors target real DOM classes for LogWatchModal, fav-btn, active-filter-pill, and interactive heatmap cells"
  - "Semantic z-index, radius, accent-sky, overlay, and Wrapped tokens eliminate colliding magic numbers and align mobile breakpoints"
---

# US-0081 — Prune dead CSS selectors, fix broken motion targets, and complete design token scales

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** dead CSS rules removed, broken `motion.css` targets repaired, and semantic `--z-*`, radius, overlay, and Wrapped tokens added to `tokens.css`,
**So that** animations actually fire on `LogWatchModal`, favorite buttons, and filter pills, empty heatmap cells stop scaling, and layer stacking never collides.

## Acceptance Criteria

```gherkin
Scenario: All 17 dead CSS selectors and 3 unused custom properties are removed without visual regression
  Given stylesheets in web/src/styles/
  When cross-referencing all CSS class selectors against TSX components
  Then dead rules (.top-header, .inline-composer, .modal-backdrop, .skeleton, .bell-col, .view-mode-btn, .star-btn.is-active, .analytics-bento-grid, unused tokens) are pruned cleanly

Scenario: Motion selectors target real DOM classes for LogWatchModal, fav-btn, active-filter-pill, and interactive heatmap cells
  Given LogWatchModal, MovieCard favorite toggle, TokenPillInput filter pills, and ActivityHeatmap
  When triggering entrance or hover interactions
  Then .log-watch-modal, .fav-btn, .active-filter-pill, and non-empty/non-zero heatmap cells match motion.css rules without scaling empty cells

Scenario: Semantic z-index, radius, accent-sky, overlay, and Wrapped tokens eliminate colliding magic numbers and align mobile breakpoints
  Given tokens.css and overlay components
  When checking stacking order and color/radius variables
  Then --z-* tokens resolve the account-popover vs drawer-backdrop z-index 60 collision, mobile bottom sheets align at <= 640px, and hardcoded hex/rgba literals use tokens
```
