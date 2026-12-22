---
id: '0065'
title: "Experience clear, WCAG-compliant hover and active states across all button variants, interactive controls, and two-step inline Delete confirmation"
status: Accepted
created: 2026-12-22
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-65"
governing_prd: "PRD-0011"
scenarios:
  - "Neutral, active, primary, and link buttons render distinct WCAG AA hover and active states across Dark and Light themes without sticky mobile touch hover"
  - "Two-step inline watch deletion differentiates Step-1 tinted warning hover from Step-2 solid danger hover and cancels on Escape"
  - "Secondary interactive controls and form inputs display consistent pointer hover and active feedback"
---

# US-0065 — Experience clear, WCAG-compliant hover and active states across all button variants, interactive controls, and two-step inline Delete confirmation

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** every button (`Cancel`, `Delete`, `Confirm Delete`, `Edit details`, chips, and primary CTAs) and interactive control across the app to display crisp, WCAG AA–compliant `:hover` and `:active` feedback—with a clear visual progression from Step-1 `Delete` to Step-2 `Confirm Delete` and `Escape` dismissal—
**So that** interactive elements never feel unresponsive or ambiguous on desktop pointers and never suffer from sticky hover states on touchscreens.

## Acceptance Criteria

```gherkin
Scenario: Neutral, active, primary, and link buttons render distinct WCAG AA hover and active states across Dark and Light themes without sticky mobile touch hover
  Given a user hovers or activates .btn, .btn-chip, .btn-active, .btn-primary, or .btn-link controls (including Cancel, Close, Reset, Filters, Edit details, and Watched date links)
  When using a fine pointer (@media (hover: hover) and (pointer: fine)) in Dark or Light mode
  Then each enabled button shifts surface, border, or link color visibly while maintaining >= 4.5:1 text and >= 3:1 border contrast
  And touch devices apply :active press feedback without leaving sticky hover states

Scenario: Two-step inline watch deletion differentiates Step-1 tinted warning hover from Step-2 solid danger hover and cancels on Escape
  Given a watch card displays the Step-1 Delete button (.btn-ghost-danger)
  When the user hovers Delete, it highlights with a tinted crimson warning fill and crimson border/text distinct from solid danger
  And when clicked, Step-2 Confirm Delete (.btn-danger) renders solid crimson with its own distinct :hover highlight alongside Cancel (.btn:hover), and pressing Escape dismisses confirmation back to Delete

Scenario: Secondary interactive controls and form inputs display consistent pointer hover and active feedback
  Given a user hovers .filter-pill-remove, .top-bar-brand-btn, .bottom-nav-btn, .wrapped-progress-seg, populated .heatmap-cell, or enabled .input / select controls
  When using a fine pointer
  Then each interactive control exposes clear hover and active visual feedback without breaking layout or WCAG 2.1 AA compliance
```
