---
id: '0064'
title: "Customize the app's ambient background from the Account menu across Genre Aura (default), Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, and Obsidian Minimal"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-64"
governing_prd: "PRD-0009"
scenarios:
  - "Default Genre Aura backdrop adapts the viewport-fixed ambient mesh to dominant watched genres and falls back cleanly on an empty library"
  - "Account menu switches and persists Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, Obsidian Minimal, and Genre Aura across Dark and Light modes"
  - "Ambient backdrops preserve WCAG AA contrast, avoid vertical gradient tiling, and yield cleanly to Wrapped's full-viewport stage"
---

# US-0064 — Customize the app's ambient background from the Account menu across Genre Aura (default), Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, and Obsidian Minimal

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** to choose my ambient background atmosphere from the Account popover—defaulting to **Genre Aura** driven by my recent watch history, with options for **Latest Watch Glow**, **Poster Wall Mosaic**, **Velvet Cinema**, and **Obsidian Minimal**—
**So that** widescreen margins feel rich, cinematic, and personalized to my library without hurting readability, contrast, or Wrapped's chapter stage.

## Acceptance Criteria

```gherkin
Scenario: Default Genre Aura backdrop adapts the viewport-fixed ambient mesh to dominant watched genres and falls back cleanly on an empty library
  Given a user has not overridden their backdrop preference
  When the app renders with watched films in the library (or with an empty library)
  Then the active backdrop defaults to "genre_aura"
  And dominant recent genres map to a tailored Dark/Light theater mesh palette (falling back cleanly to Obsidian Minimal when 0 watches exist)

Scenario: Account menu switches and persists Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, Obsidian Minimal, and Genre Aura across Dark and Light modes
  Given a user opens the Account popover from TopNavBar
  When the user selects any of Genre Aura, Latest Watch Glow, Poster Wall Mosaic, Velvet Cinema, or Obsidian Minimal
  Then the selection persists in localStorage["mr_backdrop"] across reloads and filtered library searches
  And Latest Watch Glow and Poster Wall Mosaic render cached TMDB poster artwork under adaptive Dark/Light vignette scrims (cleared on sign-out)

Scenario: Ambient backdrops preserve WCAG AA contrast, avoid vertical gradient tiling, and yield cleanly to Wrapped's full-viewport stage
  Given any backdrop option is active across Movies, Analytics, or Wrapped in Dark or Light mode
  When pages render on desktop, mobile, or short viewports
  Then the viewport-fixed backdrop layer never tiles vertically, passes @axe-core/playwright with 0 serious or critical contrast violations, and yields cleanly when Wrapped is active
```
