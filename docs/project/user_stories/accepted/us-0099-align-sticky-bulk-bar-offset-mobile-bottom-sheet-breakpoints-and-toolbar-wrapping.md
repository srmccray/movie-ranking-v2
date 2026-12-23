---
id: '0099'
title: "Pin BulkWatchActionBar flush to top viewport spacing, unify 767px mobile bottom-sheet dvh/safe-area rules, and wrap LibraryToolbar cleanly on narrow screens"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-99"
governing_prd: "PRD-0011"
scenarios:
  - "Scrolling Compact List pins BulkWatchActionBar cleanly near the top viewport edge without exposing watch rows above the sticky bar"
  - "Drawers and LogWatchModal switch to dvh-sized bottom sheets with safe-area bottom insets at the same 767px breakpoint as BottomNav"
  - "LibraryToolbar controls fit 375px-390px mobile viewports without horizontal overflow and BottomNav + Log respects prefers-reduced-motion"
---

# US-0099 — Pin BulkWatchActionBar flush to top viewport spacing, unify 767px mobile bottom-sheet dvh/safe-area rules, and wrap LibraryToolbar cleanly on narrow screens

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** `BulkWatchActionBar` to stick near the top viewport edge, bottom sheets to align with the `767px` mobile breakpoint using `dvh` and safe-area padding, and `LibraryToolbar` to wrap cleanly on `375px–390px` phones,
**So that** mobile and scrolled desktop layouts never feel misaligned or cramped.

## Acceptance Criteria

```gherkin
Scenario: Scrolling Compact List pins BulkWatchActionBar cleanly near the top viewport edge without exposing watch rows above the sticky bar
  Given the user selects watches in Compact List and scrolls down
  When BulkWatchActionBar sticks to the viewport
  Then it pins at top: var(--space-3) with a solid surface backdrop so rows do not peek awkwardly above it

Scenario: Drawers and LogWatchModal switch to dvh-sized bottom sheets with safe-area bottom insets at the same 767px breakpoint as BottomNav
  Given a viewport width between 641px and 767px or <= 640px
  When opening any DrawerShell flyout or LogWatchModal
  Then it renders as a bottom sheet using max-height: 88dvh and env(safe-area-inset-bottom) at <= 767px

Scenario: LibraryToolbar controls fit 375px-390px mobile viewports without horizontal overflow and BottomNav + Log respects prefers-reduced-motion
  Given a 375px or 390px mobile viewport
  When viewing LibraryToolbar or tapping BottomNav + Log with prefers-reduced-motion enabled
  Then view-mode toggles and sort controls wrap cleanly without horizontal overflow and scrollIntoView respects reduced motion
```
