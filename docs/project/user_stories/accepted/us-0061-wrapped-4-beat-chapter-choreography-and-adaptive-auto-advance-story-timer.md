---
id: '0061'
title: "Experience Wrapped with 4-beat chapter choreography, count-up hero numbers, sequential podium reveals, and an accessible adaptive auto-advance story timer"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-61"
governing_prd: "PRD-0012"
scenarios:
  - "Wrapped chapters animate with 4-beat choreography including backdrop drift, hero count-up numerals, fanning poster stacks, chart draws, and #3->#2->#1 podium rise"
  - "Adaptive auto-advance timer fills the active progress bar segment across Slides 1–4 and stops automatically on the final Podium slide"
  - "Users can pause and resume the Wrapped timer via the Pause/Play button, Spacebar, press-and-hold, background tab visibility, or prefers-reduced-motion"
---

# US-0061 — Experience Wrapped with 4-beat chapter choreography, count-up hero numbers, sequential podium reveals, and an accessible adaptive auto-advance story timer

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** Wrapped chapters to unfold with 4-beat animation choreography (backdrop drift, hero count-up numerals, staggered & fanning poster stacks, chart draws, and sequential `#3 → #2 → #1` podium reveals) alongside an adaptive auto-advance story timer with full WCAG 2.2.2 pause/hold controls,
**So that** my Year in Review feels genuinely celebratory and cinematic like Spotify Wrapped while staying easy to read, pause, and screenshot at my own pace.

## Acceptance Criteria

```gherkin
Scenario: Wrapped chapters animate with 4-beat choreography including backdrop drift, hero count-up numerals, fanning poster stacks, chart draws, and #3->#2->#1 podium rise
  Given a user views any Wrapped chapter with prefers-reduced-motion disabled
  When Slides 1–5 enter
  Then the backdrop poster wash drifts slowly, Slide 1 hero numerals count up with logarithmic ease-out deceleration (~500ms), posters cascade and fan outward, Genre Aura / Era Span charts draw in, and the Podium rises sequentially (#3 -> #2 -> #1) while keeping foreground text at opacity 1

Scenario: Adaptive auto-advance timer fills the active progress bar segment across Slides 1–4 and stops automatically on the final Podium slide
  Given a user opens Wrapped with multiple slides available and prefers-reduced-motion disabled
  When each non-final slide is active (6000ms for Opening, 7500ms for Genres/Credits/Eras)
  Then the active top progress segment fills smoothly from 0% to 100% and advances automatically to the next slide
  And when the final Podium slide is reached, auto-advance stops cleanly without wrapping away

Scenario: Users can pause and resume the Wrapped timer via the Pause/Play button, Spacebar, press-and-hold, background tab visibility, or prefers-reduced-motion
  Given the Wrapped adaptive story timer is running
  When the user activates the Pause/Play button, presses Space, presses and holds on the story stage (>= 200ms without triggering tap navigation), switches to a hidden browser tab, or enables prefers-reduced-motion
  Then the story countdown and active progress bar pause cleanly without timer drift or accidental slide skips
```
