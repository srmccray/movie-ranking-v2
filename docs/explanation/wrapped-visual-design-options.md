---
title: Wrapped Visual Design & Storytelling Options
diataxis_type: explanation
---

# Wrapped Visual Design & Storytelling Options (`TASK-0034`)

> **Status (Milestone 14)**: Option 1 ("Neon Cinema Aura") + blurred TMDB poster color-wash shipped in `TASK-0035`, and was subsequently expanded in `TASK-0049`, `TASK-0059`, `TASK-0061`, `TASK-0062`, and `TASK-0068` into the current **10-chapter borderless full-viewport story stage** with 4-beat choreography and adaptive auto-advance timer.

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

## 3. Selected Direction for `TASK-0035`: Neon Cinema Aura + Blurred TMDB Poster Color-Wash Hybrid

**Decision**: Combine **Option 1 ("Neon Cinema Aura")** with **Option 3's blurred TMDB poster color-wash backdrop** as a zero-dependency (`ADR-0026`) three-layer stage architecture:

1. **Layer 0 — Per-Slide Neon Cinema Aura Base Mesh**:
   - Each slide keeps its distinct multi-stop radial mesh palette (`opening`: electric indigo/violet, `genres`: emerald/cyan, `credits`: amber/crimson, `eras`: cobalt/gold, `podium`: royal obsidian/gold) so advancing chapters shifts chromatic mood immediately and guarantees a vibrant fallback whenever `poster_url` is `null`.
2. **Layer 1 — Dynamic Blurred TMDB Poster Color-Wash (`<img aria-hidden="true" />`)**:
   - Reuses cached TMDB `poster_url` values already returned in `WrappedResponse` with zero extra API or database calls:
     - `opening` & `podium`: `podium[0]?.poster_url`
     - `genres`: `podium[1]?.poster_url ?? podium[0]?.poster_url`
     - `credits`: `podium[2]?.poster_url ?? podium[0]?.poster_url`
     - `eras`: `biggest_blockbuster?.poster_url ?? hidden_gem?.poster_url ?? podium[0]?.poster_url`
   - Styled with `inset: -14%`, `filter: blur(42px) saturate(1.55) brightness(0.75)`, controlled opacity (`0.36`, boosted to `0.46` on `podium`), `onError` hide fallback, and cross-fade transitions disabled automatically under `prefers-reduced-motion: reduce`.
   - Because decorative DOM `<img>` rendering performs no pixel readback, TMDB CDN images render cleanly with zero CORS issues.
3. **Layer 2 — WCAG 2.1 AA Contrast Vignette Scrim & Frosted Cards**:
   - A directional dark vignette scrim (`rgba(8, 11, 19, 0.50)` -> `rgba(8, 11, 19, 0.90)`) plus frosted stat surfaces (`rgba(11, 15, 26, 0.72)` with `backdrop-filter: blur(12px)`) guarantees `>= 4.5:1` body text contrast and `>= 3:1` display contrast regardless of poster brightness.
4. **Taint-Safe Hybrid `<canvas>` PNG Share Card (`web/src/utils/wrappedCanvas.ts`)**:
   - Renders the Neon Cinema Aura radial gradients, vector mini Genre Aura polygon, and staggered 3-poster podium; when `posterImages[0]` loads cleanly with `crossOrigin="anonymous"`, composites a blurred `#1` poster color-wash (`ctx.filter = "blur(44px) saturate(1.5)"`, `globalAlpha = 0.34`) beneath the contrast scrim, falling back automatically to the pure Neon Cinema Aura radial mesh if CORS blocks bitmap readback.
