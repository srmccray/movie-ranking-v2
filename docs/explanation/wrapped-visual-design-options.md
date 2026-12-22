---
title: Wrapped Visual Design & Storytelling Options
diataxis_type: explanation
---

# Wrapped Visual Design & Storytelling Options (`TASK-0034`)

This research note evaluates why the initial Year in Review ("Wrapped") UI (`WrappedSlideCard.tsx`, `YearInReviewView.tsx`, `wrapped.css`, `wrappedCanvas.ts`) feels visually flat despite rich backend data (`GET /api/v1/analytics/wrapped`), and presents **three zero-dependency (`ADR-0026`) visual directions** ready for selection before implementing `TASK-0035`.

---

## 1. Diagnosis: Why the Current Wrapped Deck Feels Flat

1. **Single Static Surface Across All 5 Slides**: Every slide shares the identical `.wrapped-story-card` gradient (`linear-gradient(155deg, #161c2e 0%, #0b0d12 58%, #261442 100%)`), so advancing from Opening Reel -> Genre Aura -> Auteurs -> Time Traveler -> Hall of Fame gives zero emotional or chromatic shift.
2. **List-Box Repetition**: Four of the five slides stack identical `.wrapped-rank-row` dark rectangles (`rgba(18, 23, 34, 0.88)`), making celebratory milestones read like a settings table rather than a visual story.
3. **Under-Utilized Visual Assets**: We already compute a 6-axis genre dataset and cache TMDB `poster_url` + `backdrop_url` in Postgres, yet Slide 2 ("Genre Aura") renders no polar SVG radar silhouette and Slide 5 ("Hall of Fame") only shows tiny `40x60` (`size="sm"`) thumbnails in a vertical list.
4. **Static Typography & Chrome**: The hero stat (`2rem`) competes with adjacent boxes, there is no subtle entrance choreography (for motion-enabled users), and navigation relies on a bottom `Previous slide` / `Next slide` footer rather than full-bleed `9:16` story tap zones.

---

## 2. Three Concrete Zero-Dependency Visual Directions (`ADR-0026`)

All three concepts use **native CSS, inline SVG, DOM, and HTML5 `<canvas>` (`0` new npm packages)**, honor `prefers-reduced-motion: reduce`, maintain WCAG 2.1 AA contrast (`>=4.5:1` body, `>=3:1` large display), and stay under `400` lines per file.

### Option 1 (Recommended) — "Neon Cinema Aura" (Spotify Wrapped Kinetic Mesh & Data-Art)

- **Core Aesthetic**: Bold per-slide multi-stop radial mesh gradients inspired by Spotify Wrapped's high-contrast color chapters:
  - *Slide 1 (Opening Reel)*: Electric indigo & violet mesh (`#1d1145` / `#6d28d9`) with giant tabular hero counter (`clamp(2.8rem, 9vw, 4.2rem)`).
  - *Slide 2 (Genre Aura)*: Emerald-cyan aura (`#082f49` / `#059669`) framing a **live inline polar SVG radar silhouette** behind the Cinephile Archetype badge.
  - *Slide 3 (Auteurs & Cast)*: Amber-crimson spotlight (`#3b0a1e` / `#d97706`) with featured #1 director callout + pill cluster for top cast.
  - *Slide 4 (Time Traveler & Formats)*: Cobalt-gold timeline (`#0f172a` / `#eab308`) with an editorial SVG era-span ruler (`oldest_year ——●—— newest_year`) and crisp `Theater / Home / Airplane` format meters.
  - *Slide 5 (Hall of Fame)*: Royal obsidian-gold stage featuring a **staggered 3-poster hero podium** (`#1` elevated center poster flanked by `#2` & `#3`) + matching vibrant mesh `720x1280` `<canvas>` PNG summary card.
- **Stage Interaction**: Subtle left/right story tap-zones along the card edges (while keeping accessible `Previous` / `Next` buttons and `←`/`→` keyboard navigation) + CSS `@keyframes` staggered rise-in disabled automatically under `prefers-reduced-motion: reduce`.

```text
+--------------------------------------+
|  [====] [====] [    ] [    ] [    ]  |  <- thin 4px story progress bars
|  YOUR GENRE AURA                     |
|                                      |
|         /\                           |
|        /  \   (Live Polar SVG Radar) |
|       /____\                         |
|                                      |
|  SCI-FI                              |  <- Giant clamp() display title
|  ARCHITECT                           |
|  "You gravitate toward bold worlds." |
|  #1 Sci-Fi 4.8★  ·  #2 Drama 4.4★    |
+--------------------------------------+
```

- **Trade-offs**:
  - *Pros*: Highest "Spotify Wrapped" emotional payoff, showcases cached posters & Genre Aura visually, zero external assets.
  - *Cons*: Needs careful WCAG AA scrim contrast tuning behind bright accent meshes.

---

### Option 2 — "35mm Editorial Print" (Criterion Collection / Festival Zine)

- **Core Aesthetic**: High-craft print/cinema-festival layout inspired by Criterion essays and MUBI Notebook:
  - Obsidian ink (`#090b10`) paired with warm archival bone (`#f4efe6`) and anodized gold rules (`#fbbf24`), crisp `1px` hairline dividers, sprocket-hole film-strip edge accents, and tabular monospace metadata kickers (`ROLL 01 // 2026 WRAPPED`).
  - Asymmetric Bento stat blocks on Slide 1, numbered editorial pull-quotes for Auteurs, ticket-stub format counters (`THEATER · HOME · AIRPLANE`), and a collectible "Festival Pass" `<canvas>` PNG export.
- **Trade-offs**:
  - *Pros*: Effortless WCAG AAA contrast, timeless & distinctly cinematic (less "pop", more bespoke film journal).
  - *Cons*: Less colorful/playful than Spotify Wrapped; relies heavily on typographic hierarchy over vibrant gradients.

---

### Option 3 — "Poster-Driven Ambient Lightbox" (Apple Music Replay Blurred Backdrop)

- **Core Aesthetic**: Uses the user's `#1` podium film's cached `backdrop_url` / `poster_url` as a soft CSS-blurred (`filter: blur(36px) saturate(1.4)`) ambient canvas layer behind a `rgba(9, 12, 20, 0.72)` contrast scrim, paired with floating translucent glass (`backdrop-filter: blur(12px)`) stat cards.
- **Trade-offs**:
  - *Pros*: Every user's Wrapped automatically takes on the color palette of their favorite movie of the year.
  - *Cons*: Dependent on poster availability (`poster_url == null` needs a graceful gradient fallback); blurred image backgrounds require strict scrim testing for WCAG AA compliance, and `<canvas>` taint rules still require fallback rendering when external poster CORS headers aren't present.

---

## 3. Recommendation for `TASK-0035`

- **Recommended Pick**: **Option 1 ("Neon Cinema Aura")**, optionally borrowing the blurred `#1` poster ambient glow subtly behind Slide 5's staggered 3-poster podium. It directly solves the flat dark-box problem while keeping `wrappedCanvas.ts` 100% taint-safe and WCAG 2.1 AA compliant.
