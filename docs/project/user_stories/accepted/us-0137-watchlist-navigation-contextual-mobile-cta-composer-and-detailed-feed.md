---
id: '0137'
title: "Watchlist navigation, contextual mobile + Add CTA, inline composer, and detailed feed"
status: Accepted
created: 2026-12-27
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-137"
governing_prd: "PRD-0013"
scenarios:
  - "TopNavBar and BottomNav provide Watchlist navigation and contextual + Add CTA"
  - "Inline Add to Watchlist composer handles On Watchlist merges, Watched guards, and Detailed Feed actions"
---

# US-0137 — Watchlist navigation, contextual mobile + Add CTA, inline composer, and detailed feed

## Governing PRD
- [`PRD-0013: Watchlist and Recommendations`](../../product/accepted/prd-0013-watchlist-and-recommendations.md)

## User Story

**As a** Quinn,
**I want** a first-class Watchlist tab with a contextual mobile `+ Add` button, an inline `Add to Watchlist` composer matching the `Movies` tab, and a Detailed Feed of recommendation cards with 1-tap `+ Log Watch`,
**So that** adding and acting on recommendations feels native and effortless.

## Acceptance Criteria

```gherkin
Scenario: TopNavBar and BottomNav provide Watchlist navigation and contextual + Add CTA
  Given an authenticated user viewing the Watchlist tab
  When inspecting desktop and mobile navigation
  Then Watchlist appears as an active primary tab and BottomNav switches its accent CTA to + Add

Scenario: Inline Add to Watchlist composer handles On Watchlist merges, Watched guards, and Detailed Feed actions
  Given the Watchlist tab with an inline MovieAutocomplete search
  When the user selects an unseen movie, saves recommended_by, tags, and notes, and later taps + Log Watch
  Then the recommendation renders in Detailed Feed with alphabetical pills and transitions to watched upon logging
```
