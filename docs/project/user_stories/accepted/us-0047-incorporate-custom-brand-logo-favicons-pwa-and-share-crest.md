---
id: '0047'
title: "Incorporate custom clapperboard-podium brand logo across navigation, sign-in, favicons/PWA, Wrapped share cards, and README"
status: Accepted
created: 2026-12-21
persona: "Quinn"
target_bc: "web"
feature: "FEAT-WEB-47"
governing_prd: "PRD-0011"
scenarios:
  - "Top navigation, sign-in hero, and session boot card render the custom rounded-squircle brand mark cleanly in Dark and Light modes"
  - "Browser favicons, iOS touch icon, PWA webmanifest, OpenGraph image, and Wrapped PNG share card crest use optimized static logo assets"
---

# US-0047 — Incorporate custom clapperboard-podium brand logo across navigation, sign-in, favicons/PWA, Wrapped share cards, and README

## Governing PRD
- [`PRD-0011: Responsive Cinema UI and Mobile UX Revamp`](../../product/accepted/prd-0011-responsive-cinema-ui-and-mobile-ux-revamp.md)

## User Story

**As a** Quinn,
**I want** Movie Ranking's custom violet-and-gold clapperboard-podium logo incorporated consistently across the top navigation bar, sign-in hero, boot loader, browser favicons/PWA icons, Wrapped PNG share card, OIDC client branding, and `README.md`,
**So that** the product feels unified and unmistakably branded across browser tabs, home-screen installs, auth redirects, and shared summaries in both Dark and Light modes.

## Acceptance Criteria

```gherkin
Scenario: Top navigation, sign-in hero, and session boot card render the custom rounded-squircle brand mark cleanly in Dark and Light modes
  Given optimized cropped brand logo assets are built in web/public/
  When the user views the session boot loader, sign-in screen, or TopNavBar in Dark or Light mode
  Then BrandLogo renders crisp Retina /logo-mark.png inside a rounded squircle without emoji fallback and clicking the TopNavBar brand lockup returns to Movies
```

```gherkin
Scenario: Browser favicons, iOS touch icon, PWA webmanifest, OpenGraph image, and Wrapped PNG share card crest use optimized static logo assets
  Given web/index.html wires favicons, apple-touch-icon, site.webmanifest, and OpenGraph tags
  When a user installs the app or exports a Wrapped summary PNG via wrappedCanvas.ts
  Then browser/PWA metadata resolves cleanly with 200 OK static assets and the exported 720x1280 Wrapped PNG composites same-origin /logo-mark.png cleanly with zero CORS taint
```
