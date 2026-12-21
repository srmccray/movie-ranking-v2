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

- Navigation and watch cards use basic utility styling that lacks thumb-zone mobile ergonomics, adaptive desktop multi-column poster grids, and optimistic inline updates.

## What good looks like

1. **OLED Cinema Dark Design System**: High-contrast dark surfaces (`#0b0d12` / `#131722`), subtle poster-tinted ambient surfaces, crisp tabular numerals for stats/ratings, and unified spacing/typography tokens.
2. **Adaptive Mobile & Desktop Ergonomics**:
   - Mobile (`<768px`): thumb-zone bottom navigation bar (`Movies`, `Analytics`, `Wrapped`, `+ Log`) with `>=44px` touch targets and compact horizontal poster rows.
   - Desktop (`>=1024px`): multi-column poster/feed layout with clean keyboard focus rings.
3. **Perceived & Runtime Performance**: Optimistic UI updates for inline star/favorite/metadata edits (zero full-list reload flash), fixed `2:3` poster shimmer placeholders (`loading="lazy"`, `decoding="async"`), `prefers-reduced-motion` support, and 0 serious/critical `@axe-core/playwright` violations across viewports (`ADR-0026`).

## What this does not do

- Native iOS/Android app packaging or external UI/component library bloat (`ADR-0026`).

## Checkable Outcomes

1. Mobile (`390x844`) and desktop (`1440x900`) Playwright suites pass with zero horizontal overflow and `>=44px` interactive targets on mobile navigation.
2. Inline star and favorite updates render optimistically without flashing an empty or loading grid.
3. `@axe-core/playwright` reports 0 serious or critical WCAG 2.1 AA violations on all views.

## Linked User Stories

- [`US-0031`: Experience modern performant web and mobile cinema UI](../../user_stories/accepted/us-0031-experience-modern-performant-web-and-mobile-cinema-ui.md)

## Implementing Backlog Tasks

- [`TASK-0026`: Responsive cinema UI and mobile UX revamp](../../backlog/proposed/0026-responsive-cinema-ui-and-mobile-ux-revamp.md)
