---
id: US-0165
title: "Modularize frontend API client and reactive cross-tab cache sync"
status: Accepted
created: 2026-12-28
persona: Quinn
governing_prd: PRD-0017
feature_id: FEAT-WEB-165
---

# US-0165: Modularize frontend API client and reactive cross-tab cache sync

**As** Quinn,
**I want** watch, watchlist, and vocabulary mutations from any tab (including `Analytics` `MovieDetailDrawer`) to automatically mark inactive tabs stale,
**So that** switching back to `Movies` or `Watchlist` always shows up-to-date ratings, tags, and notes without manual page reloads.

## Acceptance Criteria

```gherkin
Feature: Reactive Cross-Tab Cache Sync

  Scenario: Editing or logging a watch from Analytics refreshes Movies upon tab switch
    Given Quinn loads Movies and switches to Analytics
    When Quinn edits a watch inside MovieDetailDrawer from Analytics and clicks the Movies tab
    Then Movies automatically re-fetches /api/v1/library/watches and renders the updated watch

  Scenario: Client modules stay focused below 200 lines
    Given web/src/api/client.ts delegates to libraryClient.ts and analyticsClient.ts
    When inspecting line counts via spec-ops health
    Then all API client files remain well under 400 lines
```
