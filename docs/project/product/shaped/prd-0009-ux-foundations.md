---
id: '0009'
title: UX Foundations
status: Shaped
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

## Implementing Backlog Tasks

- [`TASK-0007`: Catalog port, WatchEvent library & mobile quick-add UI](../../backlog/proposed/0007-catalog-and-watch-event-library-slice.md)
