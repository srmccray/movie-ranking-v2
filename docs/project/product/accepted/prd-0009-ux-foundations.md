---
id: '0009'
title: UX Foundations
status: Accepted
created: 2026-12-20
target_persona: Quinn
component: web
---

# PRD-0009 — UX Foundations

## Who this is for

- **Quinn**: Design tokens, WCAG AA accessibility, mobile-first quick-add.

## What the person cannot do today

- Inconsistent styling and desktop-first flows make logging awkward.

## What good looks like

1. Design tokens and a small reusable component set.
2. Mobile-first quick-add (<10s, reachable within two taps) and WCAG AA accessibility.
3. Graceful cold-wake loading skeletons for weekly return visits.

## What this does not do

- Native mobile apps.

## Checkable Outcomes

1. Automated a11y checks pass on all primary screens.
2. Quick-add is reachable within two taps from the home screen on mobile.
3. All colors, spacing, and typography come from design tokens, and slow cold-wake responses show non-blocking skeleton states.

## Linked User Stories

- [`US-0011`: Use the app accessibly on mobile](../../user_stories/accepted/us-0011-use-the-app-accessibly-on-mobile.md)
- [`US-0016`: View movie posters and rich metadata cards](../../user_stories/accepted/us-0016-view-movie-posters-and-rich-cards.md)
- [`US-0022`: See accessible loading spinners across views and actions](../../user_stories/accepted/us-0022-see-accessible-loading-spinners-across-views.md)
- [`US-0037`: Render a cohesive analytics loading state without empty skeleton boxes underneath](../../user_stories/accepted/us-0037-eliminate-empty-skeleton-boxes-below-analytics-loading-spinner.md)
- [`US-0041`: Experience a unified viewport-fixed Obsidian Violet and Daylight theme system with System/Dark/Light controls](../../user_stories/accepted/us-0041-unified-obsidian-violet-and-daylight-theme-system.md)
- [`US-0064`: Customize the app's ambient background from the Account menu across Genre Aura (default), Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, and Obsidian Minimal](../../user_stories/accepted/us-0064-selectable-ambient-background-themes-with-genre-aura-latest-watch-glow-and-poster-mosaic.md)
- [`US-0069`: Render all 5 Ambient Backdrop modes visibly without body background occlusion or vignette double-dimming across Dark and Light themes](../../user_stories/accepted/us-0069-fix-ambient-backdrop-css-occlusion-and-distinct-mode-rendering.md)
- [`US-0081`: Prune dead CSS selectors, fix broken motion targets, and complete design token scales](../../user_stories/accepted/us-0081-prune-dead-css-selectors-fix-broken-motion-targets-and-complete-design-token-scales.md)
- [`US-0082`: Consolidate layered stylesheets into single-owner domain stylesheets under 300 lines](../../user_stories/accepted/us-0082-consolidate-layered-stylesheets-into-single-owner-domain-stylesheets-under-300-lines.md)
- [`US-0092`: Trap Tab focus inside aria-modal dialogs, focus primary controls on LogWatchModal open, and preserve Analytics drilldown scroll and focus on Back/Escape](../../user_stories/accepted/us-0092-trap-keyboard-focus-in-modal-overlays-and-preserve-drilldown-back-navigation-state.md)
- [`US-0097`: Separate Light Mode graphical Cinema Gold from dark-amber text gold and scope dark-theme interactive tokens inside Wrapped](../../user_stories/accepted/us-0097-fix-light-mode-cinema-gold-visual-tokens-and-wrapped-stage-button-contrast.md)
- [`US-0108`: Add slow GPU-composited ambient backdrop motion across Genre Aura, Velvet Cinema, Latest Watch, and Poster Mosaic](../../user_stories/accepted/us-0108-add-slow-gpu-composited-ambient-backdrop-movement-with-reduced-motion-freeze.md)
- [`US-0124`: Render AmbientBackdrop across Wrapped page chrome while preserving opaque story stage](../../user_stories/accepted/us-0124-render-ambient-backdrop-across-wrapped-page-chrome.md)

## Implementing Backlog Tasks

- [`TASK-0010`: React + TypeScript + Vite web frontend & OpenAPI codegen](../../backlog/complete/0010-react-vite-web-frontend-and-openapi-types.md)
- [`TASK-0011`: Playwright E2E BDD & WCAG AA accessibility suite](../../backlog/complete/0011-playwright-e2e-bdd-and-wcag-axe-suite.md)
- [`TASK-0013`: Inline home composer, debounced autocomplete & visual poster cards](../../backlog/complete/0013-inline-home-composer-autocomplete-and-poster-cards.md)
- [`TASK-0017`: Accessible loading spinners, concurrent TMDB enrichment & live v1 migration](../../backlog/complete/0017-accessible-loading-spinners-and-concurrent-v1-migration.md)
- [`TASK-0033`: Fix Analytics loading state duplicate spinner & empty skeleton containers](../../backlog/complete/0033-fix-analytics-loading-spinner-and-orphan-empty-skeleton-containers.md)
- [`TASK-0038`: Unified Obsidian Violet & Daylight semantic theme system, viewport-fixed aura, and System/Dark/Light account toggle](../../backlog/complete/0038-semantic-theme-system-viewport-fixed-aura-and-light-mode.md)
- [`TASK-0064`: Add selectable viewport-fixed ambient background themes (Genre Aura default, Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, Obsidian Minimal) in the Account menu](../../backlog/complete/0064-ambient-background-theme-system-genre-aura-latest-watch-poster-mosaic-and-velvet-cinema.md)
- [`TASK-0069`: Fix Ambient Backdrop body background occlusion, vignette double-dimming, and Obsidian Minimal glow leak across Dark and Light modes](../../backlog/complete/0069-fix-ambient-backdrop-body-occlusion-vignette-dimming-and-minimal-mode.md)
- [`TASK-0081`: Prune 17 dead CSS selectors, fix 4 broken motion.css targets, and complete tokens.css scales](../../backlog/complete/0081-prune-dead-css-selectors-fix-broken-motion-selectors-and-complete-design-tokens.md)
- [`TASK-0082`: Consolidate 17 layered Milestone 8-13 stylesheets into 12 single-owner domain stylesheets (<300 lines each)](../../backlog/complete/0082-consolidate-seventeen-layered-stylesheets-into-cohesive-domain-stylesheets.md)
- [`TASK-0092`: Add dialog focus trapping, LogWatchModal primary focus, and Analytics drilldown back-navigation state preservation](../../backlog/complete/0092-add-dialog-focus-trapping-log-modal-primary-focus-and-drilldown-back-state-preservation.md)
- [`TASK-0097`: Split Light Mode Cinema Gold tokens and scope Wrapped dark-stage interactive tokens](../../backlog/complete/0097-split-light-mode-cinema-gold-tokens-and-scope-wrapped-dark-stage-interactive-tokens.md)
- [`TASK-0108`: Add slow GPU-composited ambient motion across Genre Aura, Velvet Cinema, Latest Watch, and Poster Mosaic](../../backlog/complete/0108-add-slow-gpu-composited-ambient-motion-across-genre-aura-velvet-latest-and-mosaic-backdrops.md)
- [`TASK-0124`: Render AmbientBackdrop across Wrapped page chrome while preserving opaque story stage](../../backlog/complete/0124-render-ambient-backdrop-across-wrapped-page-chrome.md)
