---
id: '0033'
title: "Streamline watch formats to theater, home, and airplane"
status: Accepted
created: 2026-12-21
persona: "Sam"
target_bc: "library"
feature: "FEAT-LIBR-33"
governing_prd: "PRD-0010"
scenarios:
  - "Progressive disclosure and edit controls offer only theater, home, and airplane watch formats"
  - "Legacy or removed watch formats are normalized on migration and rejected by the API"
---

# US-0033 — Streamline watch formats to theater, home, and airplane

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** tracked watch formats limited strictly to `theater`, `home`, and `airplane` (without `imax` or `streaming`),
**So that** picking a watch format stays fast and unambiguous without redundant choices.

## Acceptance Criteria

```gherkin
Scenario: Progressive disclosure and edit controls offer only theater, home, and airplane watch formats
  Given an authenticated user opens "+ Add details" or the inline or drawer watch editor
  When the user inspects the watch_format options and saves "theater", "home", or "airplane"
  Then only "theater", "home", and "airplane" (plus unset/none) are offered and persisted cleanly
```

```gherkin
Scenario: Legacy or removed watch formats are normalized on migration and rejected by the API
  Given the library watch API validates watch_format
  When a client submits watch_format="imax" or watch_format="streaming"
  Then the API responds with 422 Unprocessable Entity while any previously stored imax or streaming rows are normalized to theater and home
```
