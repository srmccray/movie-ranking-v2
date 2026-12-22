---
id: '0041'
title: "Experience a unified viewport-fixed Obsidian Violet and Daylight theme system with System/Dark/Light controls"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-41"
governing_prd: "PRD-0009"
scenarios:
  - "Viewport-fixed ambient canvas stays consistent across Movies, Analytics, Wrapped, loading, and error states without repeating bands"
  - "Theme defaults to System preference and switches cleanly between System, Dark, and Light inside the account popover"
  - "Both Obsidian Violet dark mode and Editorial Daylight light mode pass WCAG 2.1 AA contrast while Wrapped retains its dark cinema stage"
---

# US-0041 — Experience a unified viewport-fixed Obsidian Violet and Daylight theme system with System/Dark/Light controls

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** a cohesive, viewport-locked dark purple (`Obsidian Violet`) and light (`Editorial Daylight`) semantic theme system defaulting to `System` preference with a `System / Dark / Light` switcher inside the account popover,
**So that** the background never shifts between `Movies`, `Analytics`, and `Wrapped` or tiles on short loading/error pages, and both dark and light modes maintain crisp WCAG AA contrast.

## Acceptance Criteria

```gherkin
Scenario: Viewport-fixed ambient canvas stays consistent across Movies, Analytics, Wrapped, loading, and error states without repeating bands
  Given an authenticated or signed-out user navigates across Movies, Analytics, Wrapped, loading spinners, and error banners
  When the page renders at any document height
  Then html and body cover at least 100dvh with solid var(--bg-canvas) and a viewport-fixed body::before ambient aura layer (background-repeat: no-repeat) so the backdrop never shifts per tab or repeats vertically
```

```gherkin
Scenario: Theme defaults to System preference and switches cleanly between System, Dark, and Light inside the account popover
  Given no explicit theme override exists in localStorage
  When the app boots and the user opens the account popover in TopNavBar
  Then the resolved data-theme matches window.matchMedia("(prefers-color-scheme: dark)")
  And clicking System, Dark, or Light updates data-theme immediately, updates aria-pressed, and persists the preference in localStorage
```

```gherkin
Scenario: Both Obsidian Violet dark mode and Editorial Daylight light mode pass WCAG 2.1 AA contrast while Wrapped retains its dark cinema stage
  Given the app is rendered in Dark ("Obsidian Violet") and Light ("Editorial Daylight") modes
  When @axe-core/playwright evaluates all primary views
  Then 0 serious or critical WCAG 2.1 AA violations are reported in either mode and .wrapped-story-card preserves its dark cinema stage aesthetic
```
