---
id: '0097'
title: "Split Light Mode Cinema Gold tokens and scope Wrapped dark-stage interactive tokens"
status: Complete
prs:
  - "#147"
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0081
  - TASK-0082
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
governing_stories:
  - US-0097
---

# TASK-0097: Split Light Mode Cinema Gold tokens and scope Wrapped dark-stage interactive tokens

## Summary
Fix muddy brown Light Mode stars/chart accents and Light Mode button-hover contrast failures inside the dark Wrapped stage (`<400` lines/file; `web/package-lock.json` untouched):

1. **Split Light Mode Graphical vs. Text Gold (`tokens.css`, `app.css`, `cinema.css`, `analytics.css`)**:
   - Introduce `--star-gold-text` (`#92400e`, `>=4.5:1` on light surfaces) for `.rating-pill` and `.top-nav-pill.is-active` text, while restoring vibrant amber-gold `--star-gold` (`#d97706` / `#b45309`, `>=3:1` WCAG 1.4.11) for filled stars, bell-curve strokes, radar points, active borders, and focus rings.
2. **Scope Dark-Stage Interactive Tokens on `.wrapped-story-card` (`wrapped.css`)**:
   - Override `--bg-surface`, `--btn-hover-bg`, `--btn-hover-border`, `--btn-active-bg`, `--btn-active-hover-bg`, `--accent-text`, and `--tag-text` on `.wrapped-story-card` so hovering/pressing Wrapped controls in Light Mode never pairs `#f8fafc` text with pale `#e5defa` backgrounds.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. Light Mode stars and charts render vibrant gold, text pills stay `>=4.5:1`, Wrapped buttons stay high-contrast on hover/active in Light Mode, and `@axe-core/playwright` passes with 0 violations in both themes.
2. All files stay `<400` lines and `web/package-lock.json` remains untouched.
