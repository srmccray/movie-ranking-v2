---
id: '0101'
title: "Pin LogWatchModal header/footer, compact mobile header lockup, and keyboard-safe scroll"
status: Complete
prs:
  - "#141"
created: 2026-12-23
persona: Quinn
target_bc: web
dependencies:
  - TASK-0089
  - TASK-0091
governing_adrs:
  - ADR-0002
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
governing_stories:
  - US-0101
---

# TASK-0101: Pin LogWatchModal header/footer, compact mobile header lockup, and keyboard-safe scroll

## Summary
Make `LogWatchModal` ergonomic on both desktop and mobile when `+ Add details` is expanded or a virtual keyboard opens (`<400` lines/file; `web/package-lock.json` untouched):

1. **Pinned Header & Footer Around Scrollable Body (`LogWatchModal.tsx`, `modals.css`)**:
   - Split `.log-watch-modal` (`overflow: hidden; padding: 0; max-height: min(90dvh, 720px)`) into pinned `.log-watch-header`, scrollable `.log-watch-body` (`flex: 1; overflow-y: auto; min-height: 0` inside `<form className="inline-selected-form">`), and pinned `.log-watch-footer` (`Cancel` / `Save Watch` always visible).
2. **Compact Mobile Header & Keyboard-Safe Scroll (`LogWatchModal.tsx`, `modals.css`)**:
   - Compact `.log-watch-movie .poster-md` to `48px x 72px` at `<= 767px` inside an `88dvh` bottom sheet with `env(safe-area-inset-bottom, 0px)` footer padding, and add `onFocusCapture` on `.log-watch-body` calling `scrollIntoView({ block: "nearest" })` on focused form controls.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit/component tests and Playwright E2E + `@axe-core/playwright` assertions verify behavioral invariants and WCAG 2.1 AA compliance; zero backend domain modules mutated.

## Definition of Done
1. `LogWatchModal` keeps `.log-watch-header` and `.log-watch-footer` pinned around `.log-watch-body`, compacts the mobile header poster, and scrolls focused inputs into view.
2. Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass with every file `<400` lines and `web/package-lock.json` untouched.
