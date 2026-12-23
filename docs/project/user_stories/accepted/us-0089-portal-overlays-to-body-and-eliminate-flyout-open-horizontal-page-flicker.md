---
id: '0089'
title: "Portal flyouts and modals to document.body, clear post-settle stage transforms, prevent off-screen focus scroll, and stabilize scrollbar gutter"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-89"
governing_prd: "PRD-0011"
scenarios:
  - "Flyout drawers and LogWatchModal portal to document.body and span the true browser viewport regardless of scroll position or stage animations"
  - "Initial dialog focus uses preventScroll and clipped backdrops so off-screen slide-in transforms never shift the page horizontally"
  - "Locking and unlocking body scroll preserves layout width without horizontal app-shell jitter"
---

# US-0089 — Portal flyouts and modals to document.body, clear post-settle stage transforms, prevent off-screen focus scroll, and stabilize scrollbar gutter

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** flyout drawers and modals to portal cleanly to `document.body`, clear post-settle stage transforms, focus with `preventScroll: true`, and preserve scrollbar gutter width,
**So that** opening `MovieDetailDrawer`, `LibraryFilterFlyout`, `AnalyticsDrilldownDrawer`, or `LogWatchModal` never flickers the page horizontally or clips fixed backdrops to a `960px` container.

## Acceptance Criteria

```gherkin
Scenario: Flyout drawers and LogWatchModal portal to document.body and span the true browser viewport regardless of scroll position or stage animations
  Given the user is scrolled down on Movies or Analytics inside .view-stage and .library-feed-stage
  When opening MovieDetailDrawer, LibraryFilterFlyout, AnalyticsDrilldownDrawer, or LogWatchModal
  Then the backdrop and panel render as direct children of document.body spanning the full browser viewport without being trapped by stage transforms

Scenario: Initial dialog focus uses preventScroll and clipped backdrops so off-screen slide-in transforms never shift the page horizontally
  Given a flyout drawer begins its slide-in from translateX(100%)
  When useDialogLifecycle moves focus to the initial control inside the dialog
  Then focus({ preventScroll: true }) and overflow: hidden on the backdrop keep documentElement.scrollLeft at 0 with zero leftward page flicker

Scenario: Locking and unlocking body scroll preserves layout width without horizontal app-shell jitter
  Given the page has a visible vertical scrollbar on desktop
  When opening and closing a flyout drawer or modal
  Then scrollbar-gutter: stable and body padding compensation keep the centered .app-shell horizontally stationary
```
