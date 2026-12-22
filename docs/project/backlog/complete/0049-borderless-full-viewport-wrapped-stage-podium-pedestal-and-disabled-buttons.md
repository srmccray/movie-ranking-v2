---
id: '0049'
title: "Redesign Wrapped as a borderless full-viewport chapter stage, replace final-slide Next with Replay, fix podium pedestal height, and style .btn:disabled"
status: Complete
prs:
  - "#75"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0035
  - TASK-0038
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0011
  - PRD-0012
governing_stories:
  - US-0050
---

# TASK-0049: Redesign Wrapped as a borderless full-viewport chapter stage, replace final-slide Next with Replay, fix podium pedestal height, and style .btn:disabled

## Summary
Upgrade Wrapped from a cramped `440px` bordered card into **Option 1: Borderless Full-Viewport Chapter Stage**, fix boundary navigation on the final slide, fix podium height inversion, and add global `.btn:disabled` styling (`<400` lines/file, `0` new npm dependencies):

1. **Borderless Full-Viewport Chapter Stage (`YearInReviewView.tsx`, `WrappedSlideCard.tsx`, `wrapped.css`)**:
   - Remove the `max-width: 440px` bordered `.wrapped-story-card` container; bleed the 3-layer Neon Cinema Aura + blurred cached TMDB poster color-wash + dark vignette scrim edge-to-edge (`100vw`, `min-height: calc(100dvh - 88px)`).
   - Expand chapter content to a spacious widescreen stage (`max-width: 1040px`) with 2-column asymmetric hero/radar/credits layouts on desktop and responsive single-column stacking on mobile.
2. **Theatrical Stepped Podium Geometry (`WrappedStageVisuals.tsx`, `wrapped.css`)**:
   - Enlarge podium poster artwork (`~170–200px` wide on `#1`, `~140–160px` on `#2`/`#3`) and anchor `#2 — #1 — #3` on explicit stepped pedestal heights with consistent title line-clamping so `#1` is always visibly highest even when `#2` or `#3` wraps to two lines.
3. **Boundary-Aware Chapter Navigation (`YearInReviewView.tsx`)**:
   - Hide `"Previous slide"` on slide `1`; on the final slide (`N / N`), omit `"Next slide"` and render `"↺ Replay"` (returning to slide `1`) alongside `"Download Summary Card"` (which continues exporting the `9:16` `720×1280` PNG summary card).
   - Preserve floating progress segments, edge tap/chevron controls, and `ArrowLeft`/`ArrowRight` keyboard navigation (updating `WrappedView.test.tsx` and `web/e2e/app.spec.ts`).
4. **Global `.btn:disabled` Styling (`web/src/styles/app.css`)**:
   - Add `.btn:disabled` (`opacity: 0.42; cursor: not-allowed; pointer-events: none;`) so disabled buttons visibly dim everywhere in the app.

## Generative Property Invariants & Mutation Testing Scope
- **UI & Accessibility Invariants**: Borderless `100vw` stage bleeds without horizontal scroll overflow (`scrollWidth <= clientWidth`), `#1` podium slot stays strictly higher than `#2`/`#3` regardless of title wrapping or `prefers-reduced-motion`, slide `1` hides `Previous slide`, final slide replaces `Next slide` with `↺ Replay`, and `.btn:disabled` dims visibly.
- **INVEST & Modularity**: Scoped to `YearInReviewView.tsx`, `WrappedSlideCard.tsx`, `WrappedStageVisuals.tsx`, `wrapped.css`, `tokens.css`, `app.css`, and test specs (`<400` lines per file, `0` new npm deps).

## Definition of Done
1. Wrapped renders borderless edge-to-edge across desktop and mobile viewports with `#1` podium visibly highest, slide `1` hiding `Previous`, final slide showing `↺ Replay` instead of `Next slide`, and `.btn:disabled` visibly dimmed.
2. All files stay `<400` lines and pass `pytest`, Vitest, Playwright E2E, `@axe-core/playwright`, and SpecOps health/invariants cleanly.
