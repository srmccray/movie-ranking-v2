---
id: '0121'
title: "Animate Wrapped Viewing Rhythm weekday bars sequentially with synced count reveals"
status: Accepted
created: 2026-12-24
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WRAP-121"
governing_prd: "PRD-0012"
scenarios:
  - "Weekday bars fill sequentially from Monday to Sunday skipping zero-count days"
  - "Reduced motion and paused story deck halt sequential bar animation cleanly"
---

# US-0121 — Animate Wrapped Viewing Rhythm weekday bars sequentially with synced count reveals

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** the Wrapped Viewing Rhythm weekday bars to fill up one after another with their day counts revealing in sync,
**So that** the weekday cadence feels lively and scannable instead of appearing as a static chart.

## Acceptance Criteria

```gherkin
Scenario: Weekday bars fill sequentially from Monday to Sunday skipping zero-count days
  Given a Wrapped report with weekday_counts across Monday through Sunday
  When the Viewing Rhythm slide renders
  Then each non-zero weekday column receives an incremental --wd-step-idx starting at 0
  And each active bar fills via mr-bar-grow-y followed by its count label fading in sequentially

Scenario: Reduced motion and paused story deck halt sequential bar animation cleanly
  Given the user pauses the Wrapped story deck or enables prefers-reduced-motion reduce
  When the Viewing Rhythm slide renders
  Then paused decks freeze bar and count animations and reduced motion disables animation duration
```
