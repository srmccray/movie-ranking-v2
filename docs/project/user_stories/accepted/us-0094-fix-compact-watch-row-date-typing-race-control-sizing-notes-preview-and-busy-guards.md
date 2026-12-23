---
id: '0094'
title: "Prevent mid-keystroke date PATCH races in CompactWatchRow, align control sizing and max-date guards, surface watch notes, and show inline busy feedback"
status: Accepted
created: 2026-12-23
persona: "Sam"
target_bc: "web"
feature: "FEAT-WEB-94"
governing_prd: "PRD-0010"
scenarios:
  - "Typing a 4-digit year into CompactWatchRow date input waits for blur or Enter before saving and enforces today max date across card and compact editors"
  - "CompactWatchRow favorite button matches chip control height and surfaces existing watch notes and One & Done state accurately"
  - "In-flight watch and bulk updates disable duplicate star clicks and render inline saving feedback"
---

# US-0094 — Prevent mid-keystroke date PATCH races in CompactWatchRow, align control sizing and max-date guards, surface watch notes, and show inline busy feedback

## Governing PRD
- [`PRD-0010: Low-Friction Watch Enrichment, Tags, and Favorites`](../../product/accepted/prd-0010-low-friction-watch-enrichment-tags-and-favorites.md)

## User Story

**As a** Sam,
**I want** `CompactWatchRow` date editing to wait until I finish typing, align button heights, surface existing notes, enforce today's max date, and show clear saving indicators,
**So that** rapid inline edits in Compact List and Detailed Feed never drop keystrokes or fire premature updates.

## Acceptance Criteria

```gherkin
Scenario: Typing a 4-digit year into CompactWatchRow date input waits for blur or Enter before saving and enforces today max date across card and compact editors
  Given a user is editing a watch date in CompactWatchRow or MovieCard
  When typing a date or picking from the calendar
  Then PATCH is deferred until blur or Enter on manual keyboard input and future dates beyond today are constrained via max

Scenario: CompactWatchRow favorite button matches chip control height and surfaces existing watch notes and One & Done state accurately
  Given a watch row has notes or would_not_rewatch set
  When viewing CompactWatchRow
  Then the favorite button aligns with chip control height, the details toggle shows Edit/pencil state, and a compact note preview is visible

Scenario: In-flight watch and bulk updates disable duplicate star clicks and render inline saving feedback
  Given a watch PATCH or bulk edit request is in flight
  When the user interacts with StarRating, CompactWatchRow, or BulkWatchActionBar
  Then duplicate star clicks are disabled and an inline Saving spinner is displayed
```
