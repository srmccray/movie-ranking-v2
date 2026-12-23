---
id: '0071'
title: "Align Analytics horizontal bar rows with non-overlapping grid label tracks across Indie vs. Blockbuster, World Cinema, Venue Formats, and Runtime"
status: Accepted
created: 2026-12-22
persona: "Sam"
target_bc: "web"
feature: "FEAT-ANAL-71"
governing_prd: "PRD-0003"
scenarios:
  - "Indie vs. Blockbuster tiers render stacked title and budget range inside a dedicated label track with zero bar overlap"
  - "World Cinema, Venue Formats, Runtime, and Release Decades size their --bar-label-col grid track cleanly without child width overflow"
  - "Horizontal bar rows preserve labelRect.right <= barTrackRect.left across desktop and mobile viewports"
---

# US-0071 — Align Analytics horizontal bar rows with non-overlapping grid label tracks across Indie vs. Blockbuster, World Cinema, Venue Formats, and Runtime

## Governing PRD
- [`PRD-0003: Viewing Analytics & Insights`](../../product/accepted/prd-0003-viewing-analytics.md)

## User Story

**As a** Sam,
**I want** every horizontal bar chart row across Analytics (`Indie vs. Blockbuster`, `World Cinema & Top Tags`, `Venue Formats & Runtime`, and `Release Decades`) to allocate a properly sized grid column track for its labels,
**So that** tier titles, language names, and format icons never collide with the purple progress bars on desktop or mobile.

## Acceptance Criteria

```gherkin
Scenario: Indie vs. Blockbuster tiers render stacked title and budget range inside a dedicated label track with zero bar overlap
  Given a user opens the Viewing Analytics dashboard with budget metadata present
  When the Indie vs. Blockbuster card renders
  Then each tier displays a crisp primary name ("Indie", "Mid-Budget", "Tentpole", "Mega-Blockbuster") stacked above its muted budget range inside a minmax(128px, 148px) --bar-label-col grid track, and .bar-track starts cleanly to the right of the label with 0px overlap

Scenario: World Cinema, Venue Formats, Runtime, and Release Decades size their --bar-label-col grid track cleanly without child width overflow
  Given a user inspects World Cinema, Venue Formats & Runtime, and Release Decades on Analytics
  When the cards render
  Then .decade-row uses var(--bar-label-col) (84px for Decades/Runtime, 96px for Venue Formats, 112px for World Cinema with ellipsis truncation strictly inside the track) and no child label applies a fixed pixel width wider than its grid column

Scenario: Horizontal bar rows preserve labelRect.right <= barTrackRect.left across desktop and mobile viewports
  Given Playwright renders the Analytics dashboard at desktop (1440px) and mobile (390px) viewports
  When bounding boxes for every horizontal bar row's label and .bar-track are measured
  Then every row satisfies labelRect.right <= barTrackRect.left with zero horizontal overflow
```
