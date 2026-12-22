---
id: '0038'
title: "Unified Obsidian Violet & Daylight semantic theme system, viewport-fixed aura, and System/Dark/Light account toggle"
status: Complete
prs:
  - "#60"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0026
  - TASK-0030
governing_adrs:
  - ADR-0017
governing_prds:
  - PRD-0009
  - PRD-0011
governing_stories:
  - US-0041
---

# TASK-0038: Unified Obsidian Violet & Daylight semantic theme system, viewport-fixed aura, and System/Dark/Light account toggle

## Root Cause
1. In `web/src/styles/tokens.css`, `body` sets `background: radial-gradient(circle at top, #141a29 0%, var(--bg-canvas) 52%);` with no `min-height: 100dvh`, no `background-repeat: no-repeat`, and no explicit `background-color` on `html`. Because `52%` scales with document height, the background color shifts noticeably between `Movies` (`~4,500px`), `Analytics` (`~1,250px`), and `Wrapped` (`~760px`), and tiles vertically (`repeat-y`) every `~200px` during short-height loading spinners, error banners, and sign-in states.
2. Around 25 dark-only hex/rgba values are hardcoded across `app.css`, `cinema.css`, `modals.css`, `drawer.css`, and `analytics.css` (cool blue-slate surfaces clashing with purple accents), blocking clean Light Mode support.

## Proposed Architecture & Scope
1. **Viewport-Fixed Ambient Canvas (`web/src/styles/tokens.css`)**:
   - Replace the height-coupled `body` gradient with `html, body { background-color: var(--bg-canvas); min-height: 100dvh; }` and a viewport-locked `body::before` (`position: fixed; inset: 0; pointer-events: none; z-index: -1`) painting `--ambient-glow-1` and `--ambient-glow-2`.
2. **Dual Purple-Anchored Semantic Palettes (`tokens.css` + semantic token cleanup across all CSS files)**:
   - **Dark (`"Obsidian Violet"`)**: `--bg-canvas: #09080f`, `--bg-surface: #13111c`, `--bg-elevated: #1c1929`, `--border-subtle: #2e2942`, royal purple top aura (`rgba(139, 92, 246, 0.16)`), `--accent-solid: #7c3aed`, `--accent-text: #c4b5fd`, `--star-gold: #fbbf24`, violet heatmap ramp, `color-scheme: dark`.
   - **Light (`"Editorial Daylight"`)**: `--bg-canvas: #f6f5fa`, `--bg-surface: #ffffff`, `--bg-elevated: #f0ecfb`, `--border-subtle: #d8d2ea`, soft lavender top wash (`rgba(124, 58, 237, 0.08)`), `--text-primary: #141122`, `--text-secondary: #4a4462`, `--accent-solid: #6d28d9`, `--accent-text: #5b21b6`, WCAG AA-darkened `--star-gold: #b45309`, lavender-to-violet heatmap ramp, `color-scheme: light`.
   - Replace all hardcoded dark hex/rgba values across `app.css`, `cinema.css`, `modals.css`, `drawer.css`, and `analytics.css` with semantic tokens while keeping `.wrapped-story-card` as an intentionally dark neon cinema stage in both themes.
3. **`System` Default & Account-Popover Switcher (`web/src/hooks/useTheme.ts`, `web/src/main.tsx`, `web/src/components/TopNavBar.tsx`, `web/src/App.tsx`)**:
   - Default preference to `"system"` (`localStorage["mr_theme"]` supporting `"system" | "dark" | "light"`), synchronously apply resolved `data-theme="dark|light"` on `<html>` before first React paint in `main.tsx` (zero FOUC), and listen to `window.matchMedia("(prefers-color-scheme: dark)")` `"change"` events while `"system"` is active.
   - Render a compact `Theme` segmented selector (`System` / `Dark` / `Light` pills with `aria-pressed`) inside `.account-popover` in `TopNavBar.tsx` between the account email and `Sign Out`.

## Mutation & Property Scope
Frontend Vitest specs (`System` default, `matchMedia` live updates, `Dark`/`Light`/`System` popover selection & `localStorage` persistence) plus Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA checks in **both** Dark and Light modes and short-viewport non-repeating background checks.

## Definition of Done
1. Viewport-fixed ambient canvas renders identically across `Movies`, `Analytics`, `Wrapped`, loading, error, and sign-in states with zero vertical gradient tiling.
2. Theme defaults to `System`, switches cleanly between `System`, `Dark`, and `Light` inside `.account-popover`, and passes Vitest, Playwright E2E, and `@axe-core/playwright` with 0 serious or critical violations in both modes.
