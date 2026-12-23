---
id: '0061'
title: "Add Wrapped 4-beat chapter choreography (backdrop drift, hero count-up, fanning posters, #3->#2->#1 podium rise) and WCAG 2.2.2 adaptive auto-advance story timer"
status: Complete
prs:
  - "#103"
created: 2026-12-22
persona: Quinn
target_bc: web
dependencies:
  - TASK-0049
  - TASK-0059
  - TASK-0060
  - TASK-0062
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0061
---

# TASK-0061: Add Wrapped 4-beat chapter choreography (backdrop drift, hero count-up, fanning posters, #3->#2->#1 podium rise) and WCAG 2.2.2 adaptive auto-advance story timer

## Summary
Bring Spotify Wrapped–style celebratory pacing and chapter choreography to Year in Review (`<400` lines/file across TSX/TS/CSS; `0` new npm packages — `web/package-lock.json` untouched):

1. **Adaptive Story Timer Hook & WCAG 2.2.2 Controls (`web/src/hooks/useWrappedStoryTimer.ts`, `web/src/components/YearInReviewView.tsx`)**:
   - Implement a dedicated `<400`-line `useWrappedStoryTimer` hook managing adaptive per-slide durations (`opening: 6000ms`, all non-opening/non-podium content chapters `rhythm | genres | hits | duds | hot_takes | credits | crew | eras: 7500ms`, terminal stop on the final `podium` slide, and reset + play on `↺ Replay` or period change).
   - Track exact remaining milliseconds via `performance.now()` / `requestAnimationFrame` (updating `--story-progress` on the active progress bar segment) so pausing via the visible `⏸ Pause` / `▶ Play` toggle button, `Space` shortcut, press-and-hold (`>= 200ms` hold guard suppressing accidental edge-tap advance), or `document.visibilitychange` freezes and resumes without timer drift.
   - Default `isPaused` to `true` (manual mode) when `prefers-reduced-motion: reduce` matches.
2. **4-Beat Chapter Choreography (`WrappedSlideCard.tsx`, `WrappedStageVisuals.tsx`, `WrappedChapterPosters.tsx`, `web/src/styles/wrapped_motion.css`, `web/src/main.tsx`)**:
   - Isolate Wrapped choreography keyframes and active progress-fill rules in `<400`-line `web/src/styles/wrapped_motion.css` (using only defined CSS custom properties) so `wrapped.css` and `wrapped_stage.css` remain compact:
     - **Beat 1 (`0ms`)**: Slow Ken Burns drift (`scale(1.02) -> scale(1.08)`) on `.wrapped-poster-wash` (paused when the story timer is paused).
     - **Beat 2 (`40ms–540ms`)**: Reuse `useAnimatedNumbers` (`TASK-0060`) on Slide 1 (`opening`) for `tabular-nums` count-up (`total_watches`, `total_hours`, `average_rating`, `longest_streak_days`) settling within `~500ms` (snapping in `0ms` under `prefers-reduced-motion: reduce`).
     - **Beat 3 (`100ms–320ms`)**: `--stagger-idx` poster cascades (`45ms` steps) on bookends, mosaic tiles, and ranked rows, plus outward-fanning poster stack keyframes (`rotate(0deg)` -> `rotate(-7deg / 0deg / +7deg)`) on `#1` Genre and Top Director stacks.
     - **Beat 4 (`160ms–480ms`)**: Center-origin `scale(0.25) -> 1` bloom on `WrappedGenreAuraSvg`, left-to-right Era Span timeline bar sweep + `Viewing Venues` fill, and sequential **`#3 → #2 → #1` Podium rise** (`is-third` `80ms` -> `is-second` `190ms` -> `is-first` `340ms` with Cinema Gold glow), keeping foreground text at `opacity: 1` for `@axe-core/playwright` contrast safety.
3. **Verification Scope**:
   - Add Vitest fake-timer specs (`WrappedStoryTimer.test.tsx` / `WrappedView.test.tsx`) verifying `6000ms` / `7500ms` adaptive advance, terminal stop on `podium`, `Pause` / `Play` & `Space` toggle, press-and-hold freeze/resume without false tap-advance, `visibilitychange` auto-pause, and `prefers-reduced-motion` manual default.
   - Verify Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA compliance across Wrapped chapters on desktop and mobile (`390×844`).

## Generative Property Invariants & Mutation Testing Scope
Vitest unit & component specs verifying adaptive duration selection, pause/resume remaining-ms conservation, press-and-hold tap suppression, `visibilitychange` pause, and `prefers-reduced-motion` manual default.

## Definition of Done
1. Wrapped Slides 1–5 execute 4-beat choreography (`backdrop drift`, `~500ms` hero count-up, fanning poster stacks, chart draws, `#3 → #2 → #1` podium rise) while keeping foreground text at `opacity: 1`.
2. Adaptive auto-advance timer (`6000ms` Opening, `7500ms` on non-opening/non-podium content chapters `rhythm | genres | hits | duds | hot_takes | credits | crew | eras`, terminal stop on Podium) integrates live progress bar fill, `⏸ Pause / ▶ Play`, `Space`, press-and-hold, `visibilitychange`, and `prefers-reduced-motion`.
3. All files stay `<400` lines, `web/package-lock.json` remains untouched, and Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps invariants pass cleanly.
