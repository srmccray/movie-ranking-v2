---
id: '0069'
title: "Render all 5 Ambient Backdrop modes visibly without body background occlusion or vignette double-dimming across Dark and Light themes"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-69"
governing_prd: "PRD-0009"
scenarios:
  - "Transparent body exposes the z-index -1 ambient backdrop layer across app views"
  - "All 5 backdrop modes render distinct atmospheres with Obsidian Minimal muting default aura glow"
  - "Ambient backdrop modes maintain WCAG 2.1 AA contrast across Dark and Light themes"
---

# US-0069 — Render all 5 Ambient Backdrop modes visibly without body background occlusion or vignette double-dimming across Dark and Light themes

## Governing PRD
- [`PRD-0009: UX Foundations, Accessibility & Performance`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** selecting any of the 5 Ambient Backdrop buttons in the Account menu (`Genre Aura`, `Latest Watch`, `Poster Mosaic`, `Velvet Cinema`, `Obsidian Minimal`) to immediately and visibly transform the app canvas both live and after a full page reload,
**So that** the backdrop controls genuinely customize my cinema atmosphere across Dark and Light themes.

## Acceptance Criteria

```gherkin
Scenario: Transparent body exposes the z-index -1 ambient backdrop layer across app views
  Given a user visits signed-out, loading, Movies, or Analytics views
  When the DOM renders <AmbientBackdrop /> inside body
  Then body uses background-color: transparent over html's solid var(--bg-canvas) so z-index: -1 .ambient-backdrop is never occluded by body

Scenario: All 5 backdrop modes render distinct atmospheres with Obsidian Minimal muting default aura glow
  Given a user switches between Genre Aura, Latest Watch, Poster Mosaic, Velvet Cinema, and Obsidian Minimal in the Account menu
  When each backdrop preference is applied and persisted to localStorage["mr_backdrop"]
  Then .ambient-vignette renders only over photographic modes (latest_poster and poster_mosaic), Genre Aura renders visible corner gradients across all 6 moods in Dark and Light themes, Velvet Cinema renders visible curtain warmth, and Obsidian Minimal mutes body::before for a pure flat canvas

Scenario: Ambient backdrop modes maintain WCAG 2.1 AA contrast across Dark and Light themes
  Given the app switches across Dark/Light themes and all 5 backdrop modes
  When @axe-core/playwright and E2E backdrop assertions run
  Then body::before retains position: fixed and background-repeat: no-repeat and 0 serious or critical WCAG 2.1 AA contrast violations occur
```
