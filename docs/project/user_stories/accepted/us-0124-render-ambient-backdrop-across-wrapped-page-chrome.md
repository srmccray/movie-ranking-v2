---
id: '0124'
title: "Render AmbientBackdrop across Wrapped page chrome while preserving opaque story stage"
status: Accepted
created: 2026-12-24
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-124"
governing_prd: "PRD-0009"
scenarios:
  - "AmbientBackdrop remains mounted in the DOM when switching to the Wrapped tab"
  - "Wrapped story stage remains opaque and legible over the active backdrop theme"
---

# US-0124 — Render AmbientBackdrop across Wrapped page chrome while preserving opaque story stage

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** the user's selected ambient background theme (such as Poster Mosaic or Latest Watch) to remain visible behind the top navigation and header area on the Wrapped tab,
**So that** the Wrapped page chrome matches the rest of the app instead of showing a blank canvas.

## Acceptance Criteria

```gherkin
Scenario: AmbientBackdrop remains mounted in the DOM when switching to the Wrapped tab
  Given an authenticated user with Poster Mosaic or Latest Watch selected in Account settings
  When the user navigates to the Wrapped tab
  Then AmbientBackdrop remains mounted with its active backdrop class and vignette layers

Scenario: Wrapped story stage remains opaque and legible over the active backdrop theme
  Given AmbientBackdrop is visible behind the Wrapped header and page chrome
  When the Wrapped story deck renders
  Then .wrapped-story-card renders its own opaque chapter stage background without contrast degradation
```
