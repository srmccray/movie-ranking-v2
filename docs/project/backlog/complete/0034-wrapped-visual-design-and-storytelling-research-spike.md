---
id: '0034'
title: "Wrapped visual design & storytelling research spike (options exploration)"
status: Complete
prs:
  - "#53"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0028
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0012
governing_stories:
  - US-0038
---

# TASK-0034: Wrapped visual design & storytelling research spike (options exploration)

## Summary
Conduct a dedicated UX/visual design research spike before touching Wrapped UI code. Analyze what makes Spotify Wrapped, Apple Music Replay, and Letterboxd Year in Stats feel vibrant and celebratory compared to our current `WrappedSlideCard.tsx` + `wrapped.css` flat dark list rows. Author `docs/explanation/wrapped-visual-design-options.md` presenting **3 concrete zero-dependency (`ADR-0026`) visual concepts** covering:
- Per-slide distinct color/mesh gradient atmospheres (instead of a single static background across all 5 slides).
- Expressive kinetic display typography (`clamp()`, tabular hero counters, subtle entrance choreography respecting `prefers-reduced-motion`).
- Data-forward slide layouts replacing plain `.wrapped-rank-row` lists: embedded mini SVG Genre Aura radar silhouette, visual Top-Rated poster podium collage, and format/streak badges.
- Full-bleed `9:16` tap-left/tap-right story stage ergonomics and matching `<canvas>` share card design.

## Mutation & Property Scope
Research & architectural design artifact (`docs/explanation/wrapped-visual-design-options.md`), verified via `scripts/ci_invariants.py --all` and `spec-ops health`.

## Definition of Done
1. `docs/explanation/wrapped-visual-design-options.md` documents 3 distinct, zero-dependency visual directions with layout wireframes, CSS/SVG/Canvas feasibility, and trade-offs.
2. User reviews and selects the preferred direction to unblock `TASK-0035`.
