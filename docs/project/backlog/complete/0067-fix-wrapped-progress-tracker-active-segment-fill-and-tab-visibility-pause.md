---
id: '0067'
title: "Fix Wrapped story progress tracker off-by-one active segment fill, stale slideKey flash, and destructive visibilitychange pause"
status: Complete
prs:
  - "#107"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0061
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0067
---

# TASK-0067: Fix Wrapped story progress tracker off-by-one active segment fill, stale slideKey flash, and destructive visibilitychange pause

## Summary
Eliminate the off-by-one progress tracker behavior where Slide 1 displays 0 colored bars and Slide 9 displays 8 colored bars (`<400` lines/file across TSX/TS/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Distinct 3-State Progress Segments (`YearInReviewView.tsx`, `wrapped_motion.css`)**:
   - Distinguish `Completed` (`idx < safeIdx`: 100% solid gold `.is-filled`), `Active` (`idx === safeIdx`: `.is-active` with `aria-current="step"`, illuminated gold-tinted track + `1px solid rgba(251, 191, 36, 0.65)` rim, minimum `10%` leading fill cap `max(0.10, var(--story-progress))` while playing, and `100%` fill when manually paused at `progress === 0`), and `Upcoming` (`idx > safeIdx`: muted `var(--bg-elevated)` track).
2. **Non-Destructive Tab-Visibility Freeze (`useWrappedStoryTimer.ts`)**:
   - Track `isTabHidden` (`document.hidden`) separately from the user's manual `isPaused` preference (`isEffectivelyPaused = isPaused || isHolding || isTabHidden || durationMs === null`) so switching browser tabs pauses the countdown temporarily and resumes automatically upon return instead of locking the deck in `⏸ Pause`.
3. **Synchronous `slideKey` Progress Reset (`useWrappedStoryTimer.ts`)**:
   - Reset effective `progress` synchronously on `slideKey` change so forward/backward jumps never flash the prior slide's `--story-progress` value.
4. **Verification Scope**:
   - Extend `WrappedStoryTimer.test.tsx` to cover `aria-current="step"` and distinct active-segment state on Slide 1 and Slide `N`, synchronous `slideKey` progress reset, and non-destructive `visibilitychange` freeze/resume.

## Generative Property Invariants & Mutation Testing Scope
Vitest unit, component, and Playwright E2E/@axe-core/playwright assertions verify behavioral invariants and WCAG 2.1 AA compliance (zero backend domain changes required).

## Definition of Done
1. Slide 1 renders segment 1 visibly active/lit, Slide 9 renders segments 1–8 filled + segment 9 visibly active/lit, and tab visibility changes no longer lock the deck into manual Pause.
2. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
