---
id: '0098'
title: "Unblock Wrapped left/right edge-tap navigation on mobile viewports and eliminate 100vw scrollbar horizontal shift"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-98"
governing_prd: "PRD-0012"
scenarios:
  - "Tapping the left or right edge of Wrapped slides advances or reverses chapters cleanly on mobile, tablet, and desktop viewports"
  - "Interactive Wrapped controls remain clickable above tap zones without injecting duplicate invisible buttons into keyboard Tab order"
  - "Wrapped full-bleed stage centers flush with the layout viewport without 100vw scrollbar overhang or right-edge clipping"
---

# US-0098 — Unblock Wrapped left/right edge-tap navigation on mobile viewports and eliminate 100vw scrollbar horizontal shift

## Governing PRD
- [`PRD-0012: Year in Review (Wrapped)`](../../product/accepted/prd-0012-year-in-review-wrapped.md)

## User Story

**As a** Quinn,
**I want** Wrapped left/right edge taps to work on mobile and tablet viewports without extra invisible Tab stops and without `100vw` scrollbar shift,
**So that** story-deck navigation feels like a native mobile story viewer on every screen width.

## Acceptance Criteria

```gherkin
Scenario: Tapping the left or right edge of Wrapped slides advances or reverses chapters cleanly on mobile, tablet, and desktop viewports
  Given the user opens Wrapped on a 390px mobile or 768px tablet viewport
  When tapping the left or right edge of the story stage outside interactive controls
  Then the deck advances to the next or previous slide reliably

Scenario: Interactive Wrapped controls remain clickable above tap zones without injecting duplicate invisible buttons into keyboard Tab order
  Given the user navigates Wrapped with keyboard Tab
  When tabbing through the progress bar and deck footer controls
  Then no hidden duplicate edge-tap buttons intercept Tab order while clickable buttons remain interactive

Scenario: Wrapped full-bleed stage centers flush with the layout viewport without 100vw scrollbar overhang or right-edge clipping
  Given a desktop browser with a visible vertical scrollbar
  When viewing the full-bleed Wrapped deck
  Then .wrapped-deck-shell aligns flush with the layout viewport without 100vw horizontal overflow or right-edge clipping
```
