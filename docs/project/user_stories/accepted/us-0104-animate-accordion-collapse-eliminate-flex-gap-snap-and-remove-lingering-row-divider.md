---
id: '0104'
title: "Animate AnimatedAccordion collapse smoothly with flex-gap compensation and remove lingering CompactWatchRow divider"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-104"
governing_prd: "PRD-0011"
scenarios:
  - "Closing AnimatedAccordion runs explicit mr-accordion-fold keyframes from 1fr to 0fr without snapping"
  - "CompactWatchRow enrichment accordion collapses cleanly without a lingering top border divider or post-unmount gap jump"
---

# US-0104 — Animate AnimatedAccordion collapse smoothly with flex-gap compensation and remove lingering CompactWatchRow divider

## Governing PRD
- [`PRD-0011: Responsive Cinema UI & Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** `<AnimatedAccordion>` to use symmetric `mr-accordion-unfold` / `mr-accordion-fold` keyframes with `--accordion-gap` compensation and no redundant divider on `.compact-row-editor`,
**So that** closing Compact List or Movie Card details animates smoothly to zero height without a lingering border or layout jump.

## Acceptance Criteria

```gherkin
Scenario: Closing AnimatedAccordion runs explicit mr-accordion-fold keyframes from 1fr to 0fr without snapping
  Given AnimatedAccordion is open in CompactWatchRow, MovieCardDetails, or LogWatchModal
  When open transitions to false
  Then .accordion-shell[data-state="closing"] animates grid-template-rows and margin-top gap compensation smoothly via mr-accordion-fold

Scenario: CompactWatchRow enrichment accordion collapses cleanly without a lingering top border divider or post-unmount gap jump
  Given CompactWatchRow details are expanded and then closed
  When the accordion collapses
  Then .compact-row-editor renders without a redundant border-top divider and the row settles cleanly with zero jump on unmount
```
