---
id: '0041'
title: "Render a seamless non-repeating cinema canvas background during loading and short-page states"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-41"
governing_prd: "PRD-0009"
scenarios:
  - "Short-height loading, error, and sign-in states render a single non-repeating top spotlight over solid canvas"
---

# US-0041 — Render a seamless non-repeating cinema canvas background during loading and short-page states

## Governing PRD
- [`PRD-0009: UX Foundations`](../../product/accepted/prd-0009-ux-foundations.md)

## User Story

**As a** Quinn,
**I want** the cinema radial-gradient top spotlight to render once over a full-viewport solid `--bg-canvas` backdrop without vertical tiling,
**So that** loading states, error banners, empty views, and the sign-in screen look seamless instead of showing repeating horizontal glowing bands.

## Acceptance Criteria

```gherkin
Scenario: Short-height loading, error, and sign-in states render a single non-repeating top spotlight over solid canvas
  Given the viewport height is taller than the rendered DOM content during loading, error, or sign-in states
  When the page renders in the browser
  Then html and body cover at least 100% of the viewport height (min-height: 100dvh) with solid --bg-canvas background-color and background-repeat: no-repeat on the top radial gradient
```
