---
id: '0011'
title: Responsive Cinema UI and Mobile UX Revamp
status: Accepted
created: 2026-12-21
target_persona: Quinn
component: web
---

# PRD-0011 — Responsive Cinema UI and Mobile UX Revamp

## Who this is for

- **Quinn**: Modern, high-performance cinema dark UI tailored for both desktop web and one-handed mobile phone usage.

## What the person cannot do today

- Navigation and watch cards use basic utility styling that lacks thumb-zone mobile ergonomics, view-mode switching between detailed feed and compact poster wall, and optimistic in-place inline updates.

## What good looks like

1. **OLED Cinema Dark Design System**: High-contrast dark surfaces (`#0b0d12` / `#131722`), subtle poster-tinted ambient surfaces, crisp tabular numerals for stats/ratings, and modular stylesheets (`tokens.css`, `app.css`, `cinema.css`).
2. **Adaptive Mobile & Desktop Ergonomics + View Modes**:
   - Mobile (`<768px`): thumb-zone bottom navigation bar (`Movies`, `Analytics`, `+ Log` jump-to-composer, extensible when `Wrapped` lands in `PRD-0012`) with `>=44px` touch targets and compact horizontal poster rows.
   - Desktop (`>=1024px`): multi-column poster/feed layout with clean keyboard focus rings.
   - **Library View Modes**: Toggle between **Detailed Feed** (rich metadata, notes, inline stars) and **Compact Poster Wall** (dense `2:3` poster grid with rating/`♥` badge overlay opening `<MovieDetailDrawer />`).
3. **Perceived & Runtime Performance**: In-place optimistic tile patching (`onTilePatched` with error rollback) so inline star/favorite/metadata edits preserve infinite-scroll position and loaded pages `1..N` without full-grid reload flash, fixed `2:3` poster shimmer placeholders (`loading="lazy"`, `decoding="async"`), `prefers-reduced-motion` support, and 0 serious/critical `@axe-core/playwright` violations (`ADR-0026`).

## What this does not do

- Native iOS/Android app packaging or external UI/component library bloat (`ADR-0026`).

## Checkable Outcomes

1. Mobile (`390x844`) and desktop (`1440x900`) Playwright suites pass with zero horizontal overflow and `>=44px` interactive targets on mobile navigation.
2. Switching between **Detailed Feed** and **Compact Poster Wall** preserves infinite-scroll state and opens `<MovieDetailDrawer />` from any poster.
3. In-place optimistic star/favorite updates preserve scroll position without flashing an empty or loading grid, and `@axe-core/playwright` reports 0 serious or critical WCAG 2.1 AA violations.

## Linked User Stories

- [`US-0031`: Experience modern performant web and mobile cinema UI](../../user_stories/accepted/us-0031-experience-modern-performant-web-and-mobile-cinema-ui.md)
- [`US-0034`: Modernize top navigation bar and compact account header](../../user_stories/accepted/us-0034-modernize-top-navigation-and-account-header.md)
- [`US-0035`: Polish movie logging modal, control baseline alignment, and feed action hierarchy](../../user_stories/accepted/us-0035-align-log-movie-composer-and-control-ergonomics.md)
- [`US-0039`: Streamline library search and filters with progressive disclosure and active filter pills](../../user_stories/accepted/us-0039-streamline-library-search-and-progressive-filter-ux.md)
- [`US-0047`: Incorporate custom clapperboard-podium brand logo across navigation, sign-in, favicons/PWA, Wrapped share cards, and README](../../user_stories/accepted/us-0047-incorporate-custom-brand-logo-favicons-pwa-and-share-crest.md)
- [`US-0055`: Switch to a Pattern A Compact List view for rapid single-click star, favorite, date, format, companion, and tag editing](../../user_stories/accepted/us-0055-compact-quick-edit-list-view-for-rapid-library-editing.md)
- [`US-0060`: Experience cohesive 60fps app-wide motion across navigation, flyouts/modals, inline edit accordions, search menus, morphing analytics charts, and tactile micro-interactions](../../user_stories/accepted/us-0060-cohesive-app-wide-motion-system-chart-morphing-and-micro-interactions.md)
- [`US-0065`: Experience clear, WCAG-compliant hover and active states across all button variants, interactive controls, and two-step inline Delete confirmation](../../user_stories/accepted/us-0065-consistent-hover-and-active-states-across-all-buttons-controls-and-two-step-delete.md)
- [`US-0070`: Open library advanced filters in a full-height right-edge slide-over flyout with a scrollable body and sticky Reset / Show Results footer](../../user_stories/accepted/us-0070-library-advanced-filters-slide-over-flyout-with-sticky-footer.md)
- [`US-0072`: Experience perceptible 3-tier motion pacing across flyouts, views, and morphing charts with initial-load Analytics chart-draw choreography](../../user_stories/accepted/us-0072-expressive-three-tier-motion-pacing-and-initial-analytics-chart-choreography.md)
- [`US-0077`: Derive frontend API types from generated OpenAPI schema and unify shared frontend constants and utilities](../../user_stories/accepted/us-0077-derive-frontend-api-types-from-generated-openapi-schema-and-unify-shared-utilities.md)
- [`US-0078`: Unify accessible DrawerShell, dialog focus lifecycle, MovieDetailInspector hook, and vocabulary hook](../../user_stories/accepted/us-0078-unify-accessible-drawer-shell-dialog-focus-lifecycle-and-movie-detail-inspector.md)
- [`US-0089`: Portal flyouts and modals to document.body, clear post-settle stage transforms, prevent off-screen focus scroll, and stabilize scrollbar gutter](../../user_stories/accepted/us-0089-portal-overlays-to-body-and-eliminate-flyout-open-horizontal-page-flicker.md)
- [`US-0090`: Animate closing transitions symmetrically across flyout drawers, LogWatchModal, and the Account popover](../../user_stories/accepted/us-0090-symmetric-exit-choreography-for-flyout-drawers-modals-and-account-popover.md)
- [`US-0091`: Animate both expand and collapse transitions across inline enrichment accordions, BulkWatchActionBar, and RewatchPickBanner](../../user_stories/accepted/us-0091-smooth-expand-and-collapse-transitions-for-inline-accordions-and-transient-bars.md)
- [`US-0096`: Synchronize LibraryFilterBar active counts and search debounce with LibraryFilterFlyout Reset and remove redundant format-badge tab stops](../../user_stories/accepted/us-0096-reconcile-library-filter-counts-search-debounce-reset-and-format-badge-tab-stops.md)
- [`US-0099`: Pin BulkWatchActionBar flush to top viewport spacing, unify 767px mobile bottom-sheet dvh/safe-area rules, and wrap LibraryToolbar cleanly on narrow screens](../../user_stories/accepted/us-0099-align-sticky-bulk-bar-offset-mobile-bottom-sheet-breakpoints-and-toolbar-wrapping.md)
- [`US-0101`: Pin LogWatchModal header and Save Watch footer around an independently scrollable body with compact mobile header and keyboard-safe scrolling](../../user_stories/accepted/us-0101-pin-log-watch-modal-header-and-footer-and-optimize-mobile-keyboard-ergonomics.md)
- [`US-0102`: Convert LogWatchModal to unified DrawerShell flyout with in-drawer rewatch push and mobile visualViewport sheet](../../user_stories/accepted/us-0102-unify-log-watch-flyout-drawer-in-drawer-rewatch-and-mobile-visual-viewport-sheet.md)
- [`US-0104`: Animate AnimatedAccordion collapse smoothly with flex-gap compensation and remove lingering CompactWatchRow divider](../../user_stories/accepted/us-0104-animate-accordion-collapse-eliminate-flex-gap-snap-and-remove-lingering-row-divider.md)
- [`US-0105`: Fade out Account popover and transient bars smoothly using an accelerating exit curve](../../user_stories/accepted/us-0105-fade-and-accelerate-account-popover-and-transient-bar-exit-transitions.md)
- [`US-0161`: Keep desktop Movies and Watchlist toolbars on one row with concise view-mode chips and 1040px shell](../../user_stories/accepted/us-0161-prevent-desktop-library-toolbar-wrapping-and-widen-app-shell.md)

## Implementing Backlog Tasks

- [`TASK-0026`: Responsive cinema UI, view modes & mobile UX revamp](../../backlog/complete/0026-responsive-cinema-ui-and-mobile-ux-revamp.md)
- [`TASK-0030`: Modern unified top navigation bar & compact account menu](../../backlog/complete/0030-modern-unified-top-navigation-and-account-menu.md)
- [`TASK-0031`: UI usability, baseline alignment & Log-Watch Modal ergonomics pass](../../backlog/complete/0031-ui-usability-control-alignment-and-log-watch-composer-polish.md)
- [`TASK-0036`: Progressive-disclosure library search, quick chips & advanced filter sheet](../../backlog/complete/0036-progressive-disclosure-library-search-quick-chips-and-filter-sheet.md)
- [`TASK-0046`: Incorporate custom brand logo across top nav, sign-in hero, favicons/PWA, Wrapped share crest, OIDC client, and README](../../backlog/complete/0046-brand-logo-system-favicons-pwa-manifest-and-share-crest.md)
- [`TASK-0055`: Add Pattern A Compact List view mode with 1-click stars/favorite, auto-saving inline date & format controls, and quick-expand enrichment row](../../backlog/complete/0055-pattern-a-compact-quick-edit-list-view.md)
- [`TASK-0060`: Implement zero-dependency app-wide motion system across navigation/views, flyouts/modals/push-pop, 0fr->1fr inline accordions & search menus, 60fps SVG chart morphing, and tactile micro-interactions](../../backlog/complete/0060-app-wide-motion-system-chart-morphing-and-micro-interactions.md)
- [`TASK-0065`: Add WCAG-compliant hover/active tokens across all button variants & interactive controls and differentiate Step-1 Delete vs Step-2 Confirm Delete with Escape dismiss](../../backlog/complete/0065-consistent-button-and-control-hover-states-and-two-step-delete-progression.md)
- [`TASK-0070`: Convert LibraryFilterModal from centered dialog to full-height right-edge slide-over flyout drawer with sticky Reset/Show Results footer](../../backlog/complete/0070-convert-library-filter-modal-to-right-edge-flyout-drawer-with-sticky-footer.md)
- [`TASK-0072`: Re-tune 3-tier motion pacing (340ms full-slide flyouts, 450ms-540ms chart/KPI morphs) and add initial-load Analytics chart-draw & card stagger choreography](../../backlog/complete/0072-retune-three-tier-motion-pacing-and-add-analytics-chart-draw-choreography.md)
- [`TASK-0077`: Derive frontend client types from schema.generated.ts, centralize shared constants/utilities, and prune dead client exports](../../backlog/complete/0077-derive-frontend-client-types-from-openapi-schema-and-centralize-shared-constants.md)
- [`TASK-0078`: Unify <DrawerShell>, useDialogLifecycle, useMovieDetailInspector, and useLibraryVocabulary across flyouts and LogWatchModal](../../backlog/complete/0078-unify-drawer-shell-dialog-lifecycle-movie-inspector-and-vocabulary-hooks.md)
- [`TASK-0089`: Portal overlays to document.body, clear post-settle stage transforms, prevent off-screen focus scroll, and stabilize scrollbar gutter](../../backlog/complete/0089-portal-overlays-clear-stage-transforms-prevent-focus-scroll-and-stabilize-scrollbar-gutter.md)
- [`TASK-0090`: Add symmetric exit animations for flyout drawers, LogWatchModal, and the Account popover](../../backlog/complete/0090-add-symmetric-exit-animations-for-flyout-drawers-log-watch-modal-and-account-popover.md)
- [`TASK-0091`: Unify animated expand/collapse accordions and transient bar exit transitions](../../backlog/complete/0091-unify-animated-expand-and-collapse-accordions-and-transient-bar-exit-transitions.md)
- [`TASK-0096`: Reconcile LibraryFilterBar counts, search debounce, flyout Reset, and WatchFormatBadge tab stops](../../backlog/complete/0096-reconcile-library-filter-counts-search-debounce-flyout-reset-and-format-badge-tab-stops.md)
- [`TASK-0099`: Fix sticky BulkWatchActionBar offset, unify 767px mobile bottom sheets with dvh, and wrap LibraryToolbar](../../backlog/complete/0099-fix-sticky-bulk-bar-top-offset-unify-767px-mobile-sheets-with-dvh-and-wrap-library-toolbar.md)
- [`TASK-0101`: Pin LogWatchModal header/footer, compact mobile header lockup, and keyboard-safe scroll](../../backlog/complete/0101-pin-log-watch-modal-header-footer-compact-mobile-lockup-and-keyboard-safe-scroll.md)
- [`TASK-0102`: Convert LogWatchModal to unified DrawerShell flyout, in-drawer rewatch push, and mobile visualViewport sheet](../../backlog/complete/0102-convert-log-watch-modal-to-flyout-drawer-in-drawer-rewatch-and-visual-viewport-mobile-sheet.md)
- [`TASK-0104`: Add AnimatedAccordion fold keyframes, flex-gap compensation, and remove lingering compact editor divider](../../backlog/complete/0104-add-accordion-fold-keyframes-flex-gap-compensation-and-remove-compact-editor-divider.md)
- [`TASK-0105`: Add opacity fade and ease-in exit curve to Account popover and transient bars](../../backlog/complete/0105-add-opacity-fade-and-ease-in-exit-curve-to-account-popover-and-transient-bars.md)
- [`TASK-0161`: Shorten view-mode chips to Feed/List/Poster/Rank and widen desktop app-shell to 1040px](../../backlog/complete/0161-concise-view-mode-labels-and-1040px-desktop-app-shell.md)
