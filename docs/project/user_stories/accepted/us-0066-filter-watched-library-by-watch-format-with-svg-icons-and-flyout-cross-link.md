---
id: '0066'
title: "Filter the watched library by Theater, Home, or Airplane watch format using SVG icon chips and jump from Analytics Venue Format flyouts into filtered Movies"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-66"
governing_prd: "PRD-0010"
scenarios:
  - "Filter Modal and GET /api/v1/library/watches filter watches by theater, home, or airplane format and display an active format filter pill"
  - "Analytics Venue Formats flyout exposes Open in Movies cross-navigation pre-filtered to the selected watch format"
---

# US-0066 — Filter the watched library by Theater, Home, or Airplane watch format using SVG icon chips and jump from Analytics Venue Format flyouts into filtered Movies

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** to filter my watched library by `Theater`, `Home`, or `Airplane` watch format using the shared SVG icon chips in `LibraryFilterModal`, and jump directly from an Analytics `Venue Formats` flyout into the filtered `Movies` view,
**So that** every viewing dimension tracked on watches is consistently filterable and cross-linked end-to-end.

## Acceptance Criteria

```gherkin
Scenario: Filter Modal and GET /api/v1/library/watches filter watches by theater, home, or airplane format and display an active format filter pill
  Given a user has watches logged across theater, home, and airplane formats
  When the user selects a Viewing Format icon chip in LibraryFilterModal and clicks "Show Results"
  Then GET /api/v1/library/watches?watch_format=<format> returns only owner-scoped watches matching that format
  And LibraryFilterBar increments the Filters badge count and displays a removable active format filter pill

Scenario: Analytics Venue Formats flyout exposes Open in Movies cross-navigation pre-filtered to the selected watch format
  Given a user opens the Analytics Venue Formats flyout for "theater", "home", or "airplane"
  When the user activates "Open in Movies ->"
  Then the app switches to Movies with WatchFilters.watch_format set to that venue format
```
