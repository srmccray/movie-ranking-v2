---
id: '0039'
title: "Streamline library search and filters with progressive disclosure and active filter pills"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-39"
governing_prd: "PRD-0011"
scenarios:
  - "Default library toolbar displays a clean search input, one to two quick chips, and a Filters modal trigger"
  - "Active advanced filters render as individually removable pills with a single Clear all action"
---

# US-0039 — Streamline library search and filters with progressive disclosure and active filter pills

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** the watched library search and filter bar simplified to a clean search input, 1–2 high-frequency quick chips, a **Focused Filter Modal / Mobile Bottom Sheet** (`Filters` button) for advanced facets, and removable active filter pills,
**So that** the library toolbar feels calm and uncluttered by default while keeping every deep filter transparent and easy to reach.

## Acceptance Criteria

```gherkin
Scenario: Default library toolbar displays a clean search input, one to two quick chips, and a Filters modal trigger
  Given an authenticated user opens the Movies tab
  When the library filter toolbar renders at rest and the user clicks Filters
  Then the default bar shows only the search input, 1 to 2 quick-toggle chips (♥ Favorites and 4+ ★), and a Filters trigger (with Pick a Rewatch relocated to the section header), and clicking Filters opens a Focused Filter Modal on desktop (>=768px) or partial-height Bottom Sheet on mobile (<768px) with Escape/backdrop dismissal
```

```gherkin
Scenario: Active advanced filters render as individually removable pills with a single Clear all action
  Given an authenticated user applies advanced filters (such as rating, genre, tag, Rewatches only, or Hide One & Done) inside the Filter Modal / Bottom Sheet
  When the Filter Modal / Bottom Sheet is closed
  Then active criteria render as individually dismissible pills (e.g., "Genre: Sci-Fi ×") alongside a "Clear all" action and an active count badge on the Filters button
```
