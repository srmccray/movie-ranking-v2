---
id: '0067'
title: "Keep the active Wrapped progress bar segment visually distinct during forward/backward navigation and decouple tab-visibility freeze from manual pause"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-67"
governing_prd: "PRD-0012"
scenarios:
  - "Active Wrapped progress bar segment remains visually distinct at t=0ms and while manually paused across forward/backward navigation"
  - "Browser tab visibility freeze preserves remaining timer milliseconds without permanently locking the Wrapped deck in manual Pause"
  - "Jumping between Wrapped slides resets --story-progress synchronously without flashing stale progress from the previous slide"
---

# US-0067 — Keep the active Wrapped progress bar segment visually distinct during forward/backward navigation and decouple tab-visibility freeze from manual pause

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** the current Wrapped story progress bar segment to stay clearly lit and distinct from upcoming segments when stepping forward/backward or pausing, and for switching browser tabs to freeze only while hidden without locking my deck into Pause,
**So that** Slide 1 never appears as 0 lit bars, Slide 9 never looks identical to Slide 8, and navigating Wrapped always stays predictable.

## Acceptance Criteria

```gherkin
Scenario: Active Wrapped progress bar segment remains visually distinct at t=0ms and while manually paused across forward/backward navigation
  Given a user navigates across a multi-slide Wrapped story deck
  When the user is on Slide 1 (idx 0) or steps forward/backward to Slide 9 (idx 8)
  Then completed segments (idx < safeIdx) render 100% solid gold, upcoming segments (idx > safeIdx) render muted dark track, and the active segment (idx === safeIdx) carries aria-current="step" with an illuminated gold-rimmed track and a minimum 10% leading fill cap while playing (or 100% filled when manually paused at progress 0)

Scenario: Browser tab visibility freeze preserves remaining timer milliseconds without permanently locking the Wrapped deck in manual Pause
  Given a Wrapped story deck is playing on Slide 1 with auto-advance enabled
  When document.hidden transitions to true and then back to false
  Then the story timer freezes remaining milliseconds while the tab is hidden without mutating the user's manual isPaused preference, and resumes automatically when the tab becomes visible again

Scenario: Jumping between Wrapped slides resets --story-progress synchronously without flashing stale progress from the previous slide
  Given a Wrapped story segment has advanced partway through its timer
  When the user clicks Next slide, Previous slide, or a progress segment button
  Then the newly selected segment's --story-progress resets synchronously on render with zero 1-frame stale fill flash from the prior slide
```
