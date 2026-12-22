---
id: '0046'
title: "Incorporate custom brand logo across top nav, sign-in hero, favicons/PWA, Wrapped share crest, OIDC client, and README"
status: Complete
prs:
  - "#62"
created: 2026-12-21
persona: Quinn
target_bc: web
dependencies:
  - TASK-0030
  - TASK-0038
governing_adrs:
  - ADR-0017
  - ADR-0026
governing_prds:
  - PRD-0009
  - PRD-0011
  - PRD-0012
governing_stories:
  - US-0047
---

# TASK-0046: Incorporate custom brand logo across top nav, sign-in hero, favicons/PWA, Wrapped share crest, OIDC client, and README

## Source Artwork
Derived from the version-locked 1024x1024 master mark at [movie-ranking-logo-master.jpg](../../../assets/movie-ranking-logo-master.jpg).

## Touchpoints & Deliverables
1. **Optimized Static Asset Suite (`web/public/`)**:
   - Generate tightly cropped rounded-squircle `/logo-mark.png` (`128x128` Retina UI mark legible in both Dark and Light modes), tight-cropped `/favicon-32x32.png` & `/favicon-16x16.png`, full-bleed `/apple-touch-icon.png` (`180x180`), `/icon-192.png`, `/icon-512.png`, `/site.webmanifest` (`theme_color: "#09080f"`, `background_color: "#09080f"`, `display: "standalone"`), and `/og-image.png` (`1200x630`).
2. **Top Navigation Brand Lockup (`web/src/components/TopNavBar.tsx`)**:
   - Replace the `🎬` emoji with `<BrandLogo />` (`32x32` squircle mark) and allow clicking the brand lockup to return to the `Movies` tab.
3. **Document Head & Social Meta (`web/index.html`)**:
   - Wire `<link rel="icon">`, `<link rel="apple-touch-icon">`, `<link rel="manifest">`, `theme-color`, and OpenGraph / Twitter preview metadata.
4. **Sign-In Hero & Cold-Boot Session Card (`web/src/App.tsx`)**:
   - Render a `72x72` hero brand badge with subtle violet-gold halo above `"Movie Ranking"` on the Sign-In card and a `44x44` mark on the `"Checking your session..."` boot card.
5. **Wrapped PNG Share Card Crest (`web/src/utils/wrappedCanvas.ts`)**:
   - Composite same-origin `/logo-mark.png` (100% CORS-safe) into the header crest alongside `"MOVIE RANKING"` on exported `720x1280` Wrapped PNG summary cards.
6. **OIDC Client Branding & `README.md`**:
   - Configure `"logo_url": "https://movies.stephenmccray.com/logo-mark.png"` in sibling `../identity-service/config/clients.movie-ranking.json` (coordinated with `TASK-0043`) and add the compact brand header icon to `README.md`.

## Mutation & Property Scope
Frontend Vitest specs verifying `<BrandLogo />` rendering & brand click navigation, Playwright E2E + `@axe-core/playwright` checks across Dark & Light modes, and HTTP 200 static asset verification.

## Definition of Done
1. All `web/public/` logo, favicon, PWA, and OpenGraph assets are built cleanly from `docs/assets/movie-ranking-logo-master.jpg` and wired into `web/index.html`, `TopNavBar.tsx`, `App.tsx`, `wrappedCanvas.ts`, and `README.md`.
2. Vitest, Playwright E2E, `@axe-core/playwright` (0 serious/critical violations), and `vite build` pass cleanly.
