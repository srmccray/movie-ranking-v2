---
id: '0108'
title: "Add slow GPU-composited ambient backdrop motion across Genre Aura, Velvet Cinema, Latest Watch, and Poster Mosaic"
status: Accepted
created: 2026-12-23
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-108"
governing_prd: "PRD-0009"
scenarios:
  - "Genre Aura, Velvet Cinema, Latest Watch, and Poster Mosaic drift slowly via compositor-only transforms"
  - "Obsidian Minimal stays static and prefers-reduced-motion disables all ambient backdrop loops"
---

# US-0108 — Add slow GPU-composited ambient backdrop motion across Genre Aura, Velvet Cinema, Latest Watch, and Poster Mosaic

## Governing PRD
- [`PRD-0009: UX Foundations, Accessibility & Design System`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** non-minimal ambient backdrops (`Genre Aura`, `Velvet Cinema`, `Latest Watch`, `Poster Mosaic`) to drift subtly using GPU-composited `transform` animations while keeping `Obsidian Minimal` static and honoring `prefers-reduced-motion`,
**So that** the cinema canvas feels alive without distracting from content or burning battery.

## Acceptance Criteria

```gherkin
Scenario: Genre Aura, Velvet Cinema, Latest Watch, and Poster Mosaic drift slowly via compositor-only transforms
  Given the user selects genre_aura, velvet_cinema, latest_poster, or poster_mosaic in Account settings
  When AmbientBackdrop renders
  Then slow infinite alternate transform animations (24s-36s) drift the oversized backdrop layers without per-frame gradient repaints

Scenario: Obsidian Minimal stays static and prefers-reduced-motion disables all ambient backdrop loops
  Given the user selects minimal or enables prefers-reduced-motion reduce
  When AmbientBackdrop renders
  Then Obsidian Minimal has no animated pseudo-layers and prefers-reduced-motion disables ambient animation playback
```
