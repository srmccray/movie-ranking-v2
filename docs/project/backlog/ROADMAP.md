# Delivery Roadmap

## Milestone 1 (Complete — PR #3): Platform Foundation, Guardrails & 2-Minute Local DX (`PRD-0006`, `PRD-0007`)
- Establish Python 3.13 + `uv` workspace, hexagonal bounded contexts (`core`, `composition`, `catalog`, `library`, `analytics`, `imports`), Docker Postgres 16, and shared strict CI/preflight gates (`ADR-0013`, `ADR-0014`, `ADR-0024`).
- Deliver `scripts/dev.py up` (ports `5173` / `8100` + sibling `../identity-service` `:8000` + `--offline` `LocalIssuer` mode) and `dev.py doctor --json` (`ADR-0020`).

## Milestone 2 (Complete — PRs #4, #5, #8, #9): Cookie BFF Identity Sign-In, Catalog & Watch/Rewatch Library (`PRD-0001`, `PRD-0002`, `PRD-0009`)
- Implement Stateless Cookie BFF routes (`/api/v1/auth/login`, `/callback`, `/refresh`, `/logout`, `/me`), `X-CSRF-Token` double-submit verification via `identity-client`, and `user.deleted` webhook purge (`ADR-0015`, `ADR-0016`).
- Deliver `catalog` (`MovieMetadataPort` + fixture fake), `library` (`LibraryEntry` + `WatchEvent` with `watched_at` and `1–5` rating, rewatches, edit/delete), and mobile-first React/Vite UI with design tokens and WCAG AA checks (`ADR-0017`, `ADR-0021`, `ADR-0025`).

## Milestone 3 (Complete — PRs #6, #7): Viewing Analytics & Amazon Prime Watch-History Import (`PRD-0003`, `PRD-0004`)
- Compute activity timelines from `WatchEvent.watched_at`, rewatch totals, genre breakdown, and `1–5` rating distribution.
- Deliver idempotent Amazon Prime CSV import preserving watch dates and appending repeat viewings as rewatches.

## Milestone 4 (Complete — PRs #7, #10): Ultra-Low-Cost Serverless Deploy & v1 Neon Ratings Migration (`PRD-0008`, `PRD-0005`)
- Provision ARM64 Lambda, HTTP API, CloudFront/S3 OAC, SSM secrets, and Neon scale-to-zero Postgres via AWS CDK targeting `<$2/month` (`~$0–$1/month` expected) (`ADR-0018`, `ADR-0019`).
- Run one-time read-only v1 Neon JSON export and idempotent frontdoor import mapped to Sam's `sub`, verified by count and SHA-256 checksum parity (`ADR-0023`).

## Milestone 5 (Complete — PRs #12–#15): Visual Poster UX, Inline Home Logging & Live-Enriched v1 Migration (`PRD-0002`, `PRD-0005`, `PRD-0009`)
- Defer Amazon Prime CSV import (`PRD-0004`) to `idea/` and streamline navigation to `Movies` and `Analytics`.
- Expand `movies` persistence (`Alembic 0003`) to store full TMDB stats, credits (`director`, `top_cast`), financials (`budget`, `revenue`), and `imdb_id`, plus live-TMDB-enriched v1 Neon migration (`scripts/migrate_v1_to_v2.py`).
- Deliver inline home-page Add Movie composer with debounced poster autocomplete (`US-0013`, `US-0014`) and `80x120` visual poster cards (`US-0016`).

## Milestone 6 (Complete — PRs #16–#20): Per-Watch Feed Tiles, Activity Heatmap, Hardened Guardrails & Launch at `movies-2.stephenmccray.com` (`PRD-0002`, `PRD-0003`, `PRD-0007`, `PRD-0008`)
- Harden local/CI guardrails (SQLite `String(N)` overflow check, PR ARM64 container smoke + Trivy scan, SHA/digest pinning, `main` branch protection).
- Render each watch/rewatch as its own inline-editable feed tile (`US-0018`) and add the GitHub-style rolling-year `ActivityHeatmap` (`US-0019`).
- Provision Neon `movie-ranking-v2`, `/movie-ranking-v2/prod/*` SSM secrets, `auth.stephenmccray.com` callback, ECR container Lambda + CloudFront custom domain, and launch live at `https://movies-2.stephenmccray.com` (`US-0021`).

## Milestone 7 (Complete — PRs #21–#27): Accessible Loading Spinners, Production 54-Movie v1 Migration, `movies.stephenmccray.com` Cutover, v1 Retirement & Strict SpecOps Enforcement (`PRD-0005`, `PRD-0007`, `PRD-0008`, `PRD-0009`)
- Add accessible `LoadingSpinner` states across session check, sign-in/out, library, analytics, autocomplete, and watch-tile actions (`US-0022`), plus bounded-concurrency TMDB enrichment and live 54-movie v1 -> v2 Neon migration (`TASK-0017`).
- Cut over production to `https://movies.stephenmccray.com` and retire v1 AWS `MovieRankingStack`, `/movie-ranking/prod/*` SSM secrets, Neon `hidden-leaf-23380090`, and archive `srmccray/movie-ranking` (`US-0023`, `TASK-0018`).
- Mechanically enforce active `Refined` SpecOps tasks on non-`docs/` commits and PRs alongside full relational graph checks (`US-0024`, `TASK-0019`).

## Milestone 8 (Complete — PRs #28–#39): Feed Sort Stability, Infinite Scroll, Genre Spiderweb Radar, Search/Detail Drawer, Low-Friction Watch Enrichment, Cinema UI Revamp & Year in Review Wrapped (`PRD-0002`, `PRD-0003`, `PRD-0010`, `PRD-0011`, `PRD-0012`)
- Fix the `App.tsx` sort-reset race (`TASK-0020`), replace manual pagination with `IntersectionObserver` infinite scroll (`TASK-0021`), and port/upgrade the 6-axis SVG genre spiderweb radar chart (`TASK-0022`).
- Add watched-library search, smart filters & Random Rewatch Picker (`TASK-0023`), DB-first `<MovieDetailDrawer />` (`TASK-0024`), and progressive-disclosure `notes`, `would_not_rewatch`, `watch_format`, `is_favorite`, and `tags` (`TASK-0025`).
- Revamp the React/Vite UI into an OLED cinema dark theme with thumb-zone mobile bottom navigation, Detailed Feed vs. Compact Poster Wall view modes, and in-place optimistic inline edits (`TASK-0026`).
- Deliver `GET /api/v1/analytics/wrapped` (`TASK-0027`) and the `9:16` Spotify Wrapped–style story deck UI with taint-safe `<canvas>` PNG summary card export (`TASK-0028`).

## Milestone 9 (Complete — PRs #47–#55): Watch Formats, UI Polish, Wrapped Design Spike & Docs (`PRD-0006`, `PRD-0009`, `PRD-0010`, `PRD-0011`, `PRD-0012`, `US-0033`–`US-0039`)
- Narrow tracked `watch_format` choices strictly to `theater | home | airplane` (`TASK-0029`).
- Fix the Analytics loading state rendering empty skeleton boxes underneath the spinner (`TASK-0033`).
- Modernize the desktop/mobile top navigation bar & compact account menu (`TASK-0030`).
- Polish control baseline alignment, Option A `Log-Watch Modal` ergonomics, and card action hierarchy (`TASK-0031`).
- Declutter library search & filters with quick chips, Pattern A Filter Modal, and active filter pills (`TASK-0036`).
- Run a Wrapped visual design & storytelling research spike (`TASK-0034`).
- Refresh `README.md` and the full Diataxis `docs/` tree to match all shipped endpoints and architecture (`TASK-0032`).

## Milestone 10 (Complete — PRs #60–#69): Theme System, Auth Polish, Brand Logo, Watch Ergonomics, Wrapped Hybrid & Bento Analytics (`PRD-0001`, `PRD-0003`, `PRD-0009`, `PRD-0010`, `PRD-0011`, `PRD-0012`, `US-0038`, `US-0041`–`US-0047`, `TASK-0035`, `TASK-0038`–`TASK-0046`)
- Deliver unified Obsidian Violet (dark) & Editorial Daylight (light) semantic theme system with viewport-fixed aura and account-popover `System / Dark / Light` toggle (`TASK-0038`).
- Add single-flight token refresh mutex and graceful session-expiry recovery (`TASK-0039`).
- Incorporate custom clapperboard-podium brand logo across top nav, sign-in, favicons/PWA, Wrapped share crest, OIDC client, and `README.md` (`TASK-0046`).
- Scope Movie Ranking sign-in to Google via OIDC `idp_hint=google` and per-client `identity-service` policy (`TASK-0043`).
- Default new watch logs to unselected star rating and `Home` viewing format (`TASK-0044`).
- Track per-watch `"Watched with"` companion pills in add/edit UI, feed tiles, and library filters (`TASK-0045`).
- Implement the Wrapped visual direction selected from `TASK-0034` (`TASK-0035`).
- Deliver time-scoped Bento cinema analytics (`M1`–`M7`), dynamic 2027+ year rollover, and drawer/library cross-links (`TASK-0040`, `TASK-0041`, `TASK-0042`).

## Milestone 11 (Complete — PRs #73–#77, #80): Rating Bell Curve, Companion/Tag Combobox, Borderless Wrapped Stage & Analytics Drill-Down (`PRD-0003`, `PRD-0009`, `PRD-0010`, `PRD-0011`, `PRD-0012`, `US-0048`–`US-0052`, `TASK-0047`–`TASK-0052`)
- Fix Rating Bell Curve `--accent-hover` IACVT bug, redesign baseline histogram + SVG curve overlay, and guard CSS `var()` tokens (`TASK-0047`).
- Fix immediate `watched_with`/`tags` save reconciliation and add owner vocabulary endpoint + Pattern A tokenized pill combobox & 1-tap filter pills (`TASK-0048`).
- Redesign Wrapped as a borderless full-viewport chapter stage with stepped podium elevation, terminal `Replay` navigation, and `.btn:disabled` styling (`TASK-0049`).
- Balance Analytics 6-KPI strip with `6×1` -> `3×2` -> `2×3` even-divisor responsive breakpoints (`TASK-0050`).
- Add time-scoped Analytics drill-down slide-over flyout for genres, directors, cast, decades, and tags with in-drawer movie push/pop (`TASK-0051`).

## Milestone 12 (Complete — PRs #84–#103): Interactive Analytics Trilogy, 10-Chapter Animated Wrapped, Compact & Bulk Library Editing, Ambient Backdrops & App-Wide Motion (`PRD-0003`, `PRD-0009`, `PRD-0010`, `PRD-0011`, `PRD-0012`, `US-0053`–`US-0066`, `TASK-0053`–`TASK-0066`)
- **UI Polish, Pills & Format Filtering**: Upgrade Rating Bell Curve line distinction (`TASK-0053`), standardize Dark/Light hover/active tokens & two-step Delete progression (`TASK-0065`), sort displayed tag/companion pills alphabetically (`TASK-0057`), replace raw format text with House/Ticket/Airplane SVG icons (`TASK-0058`), and add end-to-end `watch_format` library filtering & flyout cross-linking (`TASK-0066`).
- **Interactive Analytics Expansion**: Extend drill-down flyouts across all 14 Analytics dimensions (`TASK-0054`), eliminate row-locked Bento gaps with two balanced vertical columns, and add Viewing Companions, Budget Scale, and enriched Critic Calibration & World Cinema cards (`TASK-0063`).
- **10-Chapter Animated Wrapped**: Add poster storytelling to Slides 1–4 (`TASK-0059`), expand Wrapped to 10 adaptive chapters (`rhythm`, `hits`, `duds` with smart fallback, `hot_takes`, `crew`, World Passport) + refreshed PNG Summary Card (`TASK-0062`), and layer 4-beat choreography with an accessible adaptive auto-advance timer (`TASK-0061`).
- **Rapid Library Editing**: Deliver Pattern A Compact Quick-Edit List (`TASK-0055`) and transactional multi-select Bulk Watch Editing (`TASK-0056`).
- **Ambient Backdrops & 60fps Motion**: Add 5 selectable viewport-fixed ambient backgrounds (`Genre Aura` default, `Latest Watch Glow`, `Poster Wall Mosaic`, `Velvet Cinema`, `Obsidian Minimal`) in the Account menu (`TASK-0064`) and a cohesive app-wide 60fps motion & SVG chart morphing system (`TASK-0060`).

## Milestone 13 (Complete — PRs #107–#118): Post-Release Polish & Bug Fixes (`PRD-0003`, `PRD-0009`, `PRD-0011`, `PRD-0012`, `US-0067`–`US-0072`, `TASK-0067`–`TASK-0072`)
- **Wrapped Progress Tracker**: Fix off-by-one active segment fill, synchronous `slideKey` progress reset, and non-destructive tab-visibility freeze (`TASK-0067`).
- **Wrapped Stage Scale & Proportions**: Overhaul 10-slide viewport fit, vertical centering, hybrid centered showcase layouts (`Hits`, `Duds`, `Hot Takes`), enlarged posters/typography, and active chapter radial atmospheres (`TASK-0068`).
- **Ambient Backdrop Visibility**: Fix `body` background occlusion over `z-index: -1` `.ambient-backdrop`, restrict `.ambient-vignette` to photographic modes, and mute `body::before` in `Obsidian Minimal` (`TASK-0069`).
- **Library Filter Flyout**: Convert `LibraryFilterModal` into a full-height right-edge slide-over flyout drawer with a scrollable body and sticky `Reset` / `Show Results` footer (`TASK-0070`).
- **Analytics Bar Label Alignment**: Fix horizontal bar label overlap across `Indie vs. Blockbuster`, `World Cinema`, `Venue Formats`, and `Runtime` via `--bar-label-col` grid track sizing (`TASK-0071`).
- **Expressive 3-Tier Motion & Chart Choreography**: Slow down transitions (`340ms` full-slide flyouts, `450ms–540ms` chart/KPI morphs) and add initial-load Analytics card cascades, radar bloom, bell-curve stroke draw, and bar sweeps (`TASK-0072`).

## Milestone 14 (Complete — PRs #121–#138): Full-Stack Unification, Hardening & Codebase Cleanup (`PRD-0001`–`PRD-0003`, `PRD-0006`–`PRD-0012`, `US-0073`–`US-0088`, `TASK-0073`–`TASK-0088`)
- **Backend Correctness & DB Hygiene**: Fix BFF `401` cookie clearing, pool outbound `httpx`, add `ValidationProblem` & typed OpenAPI contracts (`TASK-0073`), register Alembic ORM metadata, enable SQLite `PRAGMA foreign_keys=ON`, and add composite indexes & CHECK constraints (`TASK-0074`).
- **DDD Unification & Query Modularity**: Decouple `catalog` -> `library`, retire legacy entry/analytics routes, unify Library writes/queries & batched v1 migration (`TASK-0075`), and unify Analytics `AnalyticsWatchSample`, single SQL loader, shared dimension calculators, and `ConfigDict(from_attributes=True)` DTOs (`TASK-0076`).
- **Frontend Types, Overlays & Shared Primitives**: Derive API client types from `schema.generated.ts` (`TASK-0077`), unify `<DrawerShell>`, `useDialogLifecycle`, `useMovieDetailInspector`, and `LibraryFilterFlyout` (`TASK-0078`), fix collapsed add-watch details & unify enrichment/delete/pill primitives + split `LibraryView`/`useWatchFeed` (`TASK-0079`), and extract Analytics/Wrapped shared primitives + deduplicate SVG/rAF math (`TASK-0080`).
- **CSS Token Completion & Stylesheet Consolidation**: Prune 17 dead selectors, fix 4 broken `motion.css` targets, add `--z-*`/surface tokens (`TASK-0081`), and consolidate 17 layered stylesheets into 12 single-owner domain files `<300` lines each (`TASK-0082`).
- **Tests, Guardrails, CI/Infra & Docs**: Unify backend/frontend test fixtures & split near-limit suites (`TASK-0083`, `TASK-0084`), sync DDD purity & `mutmut` domain scopes + score `suspicious` mutants (`TASK-0085`), harden `--fail-on-replacement`/`.dockerignore`/SHA parity/CDK tests (`TASK-0086`), fix `build_docs.py` & refresh all docs (`TASK-0087`), and align standalone CDK `ApiFunction` ECR wiring & `deploy-role.ts` ARNs (`TASK-0088`).

## Milestone 15 (Complete — PRs #139–#151): UI/UX Bug Fixes, Symmetric Exit Choreography & Interaction Consistency (`PRD-0002`, `PRD-0003`, `PRD-0009`–`PRD-0012`, `US-0089`–`US-0101`, `TASK-0089`–`TASK-0101`)
- **Overlay Viewport Containment & Exit Choreography**: Portal flyouts/modals to `document.body`, clear post-settle stage transforms, focus with `preventScroll: true`, and stabilize `scrollbar-gutter` (`TASK-0089`); add symmetric exit animations for `DrawerShell`, `LogWatchModal`, and Account popover (`TASK-0090`); unify animated two-way `<AnimatedAccordion>` and transient bar exits (`TASK-0091`); pin `LogWatchModal` header/footer around a scrollable body with compact mobile header (`TASK-0101`).
- **Focus Trapping & Combobox Ergonomics**: Trap `Tab`/`Shift+Tab` inside modal dialogs, focus `StarRating` first in `LogWatchModal`, and preserve `AnalyticsDrilldownDrawer` scroll/focus on `Escape` / `← Back` (`TASK-0092`); float `MovieAutocomplete` and `TokenPillInput` menus with outside-click dismissal, arrow-key selection, and non-destructive quick chips (`TASK-0093`).
- **Library Inline Editing, Quick Actions & Filter Parity**: Fix `CompactWatchRow` mid-keystroke date `PATCH` race, control height, notes indicator, `max={today}`, and busy spinners (`TASK-0094`); add 1-tap `Log Rewatch` and `♥ Favorite` toggle to `MovieDetailDrawer` and `RewatchPickBanner` (`TASK-0095`); reconcile `LibraryFilterBar` counts, search debounce, flyout `Reset`, and `WatchFormatBadge` tab stops (`TASK-0096`).
- **Theme Contrast & Wrapped Mobile/Stage Fixes**: Split Light Mode graphical vs. text gold tokens and scope dark-stage interactive tokens on `.wrapped-story-card` (`TASK-0097`); unblock Wrapped mobile/tablet edge-tap navigation without extra Tab stops and eliminate `100vw` scrollbar shift (`TASK-0098`).
- **Mobile Layout Polish & Analytics/Feed Recovery**: Fix sticky `BulkWatchActionBar` offset, unify `767px` `dvh` bottom sheets, and wrap `LibraryToolbar` cleanly (`TASK-0099`); make `ActivityHeatmap` scope-aware, add Director/Cast `Open in Movies` cross-links, reset scroll on tab change, and surface watch-feed error recovery (`TASK-0100`).

## Milestone 16 (Complete — PRs #152–#161): Mobile Composer Flyout, Motion Physics & Ambient Backdrop Polish (`PRD-0003`, `PRD-0009`–`PRD-0012`, `US-0102`–`US-0108`, `TASK-0102`–`TASK-0108`)
- **Mobile Composer & Unified Flyout (`TASK-0102`)**: Convert `LogWatchModal` to `<DrawerShell>`, push `+ Log Rewatch` in-place inside `MovieDetailDrawer`, sync mobile form sheets to `window.visualViewport`, use container-only scroll math, blur `MovieAutocomplete` on select, and enforce `16px` mobile inputs.
- **Compact List & Exit/Press Motion Physics (`TASK-0103`–`TASK-0106`)**: Prevent `CompactWatchRow` saving-spinner & delete-confirm wrapping (`TASK-0103`), animate `<AnimatedAccordion>` collapse cleanly without lingering row dividers (`TASK-0104`), fade out Account popover & transient bars with `--ease-in-ui` (`TASK-0105`), and preserve `GenreRadarChart` centering on `:active` press (`TASK-0106`).
- **Anchored Entrances & Ambient Cinema Motion (`TASK-0107`, `TASK-0108`)**: Replace naked vertical scooting on Wrapped & Analytics entrances with anchored opacity fades (`TASK-0107`), and add slow GPU-composited drift across `Genre Aura`, `Velvet Cinema`, `Latest Watch`, and `Poster Mosaic` (`TASK-0108`).

## Milestone 17 (Complete — PRs #162–#165): Shared Platform CI Migration (`PRD-0007`, `PRD-0008`, `US-0109`, `US-0110`, `TASK-0109`, `TASK-0110`, `ADR-0027`)
- **CI Guardrails & Hooks Cutover (`TASK-0109`)**: Adopt dev-only 40-char SHA-pinned `srmccray/platform-ci`, `[tool.platform_ci.*]` config, `ci.yml` composite actions, and `platform-ci hooks install`.
- **Reusable Workflows & Live Verification (`TASK-0110`)**: Migrate `deploy.yml`, `canary.yml`, `deploy-pages.yml`, `mutation.yml`, and `dependency-audit.yml` to SHA-pinned reusable workflows, retire extracted scripts, and verify live production deploy & smoke checks.

## Milestone 18 (Complete — PRs #166–#169): Shared Platform CDK Migration (`PRD-0008`, `US-0111`, `US-0112`, `TASK-0111`, `TASK-0112`, `ADR-0028`)
- **Zero-Replacement Infra Swap (`TASK-0111`)**: Compose both stacks from `@srmccray/platform-cdk` pinned by 40-char SHA, delete the duplicated `infra/lib` constructs, and prove identical synth output and a 0-replacement live `cdk diff`.
- **Uniform API Monitoring (`TASK-0112`)**: Add platform-cdk `ApiMonitoring` (SNS topic plus Lambda errors, throttles, p95 duration and API 5XX alarms) as a purely additive change.

## Milestone 19 (Complete — PRs #171–#177): Shared Platform Adoption Cleanup (`PRD-0006`–`PRD-0008`, `US-0114`–`US-0118`, `TASK-0114`–`TASK-0118`)
- **Docs & ADR Hygiene (`TASK-0114`)**: Supersede ADR-0024 with ADR-0027 and remove living-doc references to retired local scripts.
- **Frontdoor-Only Platform Tests (`TASK-0115`)**: Delete local re-tests of `platform_ci.*` internals; keep repo-compliance checks through the `platform-ci` CLI.
- **Pin Bump & Hook Consolidation (`TASK-0116`)**: Pin platform-ci past upstream TASK-0021/TASK-0022, configure `[tool.platform_ci.hooks] pre_push`, retire `.pre-commit-config.yaml` and dead `.github/actions/**` filters.
- **Agent Rules Sync (`TASK-0117`)**: Align `AGENTS.md`, `GEMINI.md`, `.agents/skills/**` and `docs/operating-manual.md` with the real preflight, and add the upstream-first platform-ci/platform-cdk invariant.
- **Alarm Delivery (`TASK-0118`, standalone infra)**: Pass `ALERT_EMAIL` through the reusable deploy so `ApiMonitoring` alarms reach a subscriber. `TASK-0113` (deploy `MovieRankingOidcRoleStack`) stays a separate operator action.

## Milestone 20 (Complete — PRs #178–#180): platform-ci 6c37191 Pin Bump (`PRD-0007`, `US-0119`, `TASK-0119`)
- **Real PR cdk diff (`TASK-0119`)**: Pin platform-ci to `6c37191` (upstream TASK-0023–TASK-0025) so `pr-aws-preflight` diffs from `infra/` and rejects empty diffs, and `worktree finish` passes the pre-commit graph check.

## Milestone 21 (Complete — PRs #181–#183): Adopt platform-ci Agent Rules (`PRD-0007`, `US-0120`, `TASK-0120`)
- **Managed AGENTS.md block (`TASK-0120`)**: Adopt the `platform-ci:begin/end` rules (platform-ci ADR-0013/0014/0015) exactly as `bootstrap` generates them, correct the bootstrap invariant, and sync GEMINI.md and `docs/operating-manual.md`.

## Milestone 22 (Complete — PRs #184–#215): Wrapped Chapter Choreography, Genre Radar Alignment, Hero KPI Flyouts & 100% Apportionment (`PRD-0003`, `PRD-0009`, `PRD-0012`, `US-0121`–`US-0131`, `TASK-0121`–`TASK-0131`)
- **Wrapped Chapter Choreography & Chrome (`TASK-0121`–`TASK-0126`)**: Sequential Viewing Rhythm bar fills, larger/wider Genre Aura triptych fanout + slower rank cascade, bespoke Hits/Duds/Contrarian showcase choreography, persistent `<AmbientBackdrop />` behind Wrapped page chrome, `credits` marquee & `crew` split-meter/co-pilot/solo fallback, and `eras` chrono-timeline/World Passport + `#3 -> #2 -> #1` podium countdown finale.
- **Analytics Alignment, Crew Pill, Hero KPI Flyouts & 100% Apportionment (`TASK-0127`–`TASK-0131`)**: Fix Genre Breakdown `"Science Fiction"` bar-track alignment & outward `"Sci-Fi"` radar vertices, make `"With Crew"` interactive with split-pill parity, turn all 6 Hero KPI tiles into tailored drilldown flyouts, and enforce exact 100% Largest-Remainder percentage apportionment across Analytics & Wrapped.

## Milestone 23 (Complete — PRs #219–#230): Watchlist & Recommendations, 3-Mode Curation & Top Recommenders Analytics (`PRD-0013`, `PRD-0003`, `US-0135`–`US-0141`, `TASK-0135`–`TASK-0141`)
- **Watchlist Domain, Derived Watched Lifecycle & Detail Provenance (`TASK-0135`–`TASK-0136`)**: Pure `WatchlistEntryAggregate` with `+1 Recommender` merge, `409` guard for already-watched films, Watchlist -> `LibraryEntry` tag carry-over, `on_watchlist` catalog search overlay, derived `is_watched` feed (`status=unwatched` default), filter-aware random picker, and `MovieDetailResponseDTO` provenance.
- **Watchlist 3-Mode UI & Contextual Mobile Flow (`TASK-0137`–`TASK-0139`)**: Top-level `Watchlist` tab, contextual mobile `+ Add` CTA, inline `"Add to Watchlist"` composer, `Unwatched | Watched | All` status chips, slide-over filter flyout, `"Pick a Watch"` banner, `Detailed Feed`, `Compact Quick-Edit List` with bulk actions, `Poster Wall`, and `MovieDetailDrawer` provenance.
- **Top Recommenders Analytics, E2E BDD & Docs (`TASK-0140`–`TASK-0141`)**: `Recommendations & Top Recommenders` Bento card with Largest-Remainder 100% split, interactive recommender drilldowns + `Open in Watchlist →` cross-links, Playwright E2E + WCAG AA axe suite, and Diataxis documentation refresh.

## Milestone 24 (Complete — PRs #232–#239): Watchlist UI/UX & View-Mode Parity with Movies (`PRD-0013`, `US-0142`–`US-0145`, `TASK-0142`–`TASK-0145`)
- Align `WatchlistToolbar` ordering (`Pick a Watch` -> `.view-mode-toggle` -> `Sort by`), sort-aware section headings, `.library-feed-stage` view transitions, and `40px` `WatchlistFilterBar` status buttons (`TASK-0142`), and tighten toolbar headings/sort copy so the desktop toolbar fits on a single row (`TASK-0145`).
- Align `WatchlistCard` inline details hierarchy (`.enrichment-panel`, `.btn-link` toggle, hidden note preview while editing) and fix clipped `.input:focus-visible` / `:hover` outlines and accordion suggestion popovers (`TASK-0143`).
- Rebuild `CompactWatchlistList` / `CompactWatchlistRow` (`compact_list.css` horizontal layout, inline date commit, details accordion, two-step delete) and `WatchlistPosterWallGrid` (`cinema.css` clean borderless poster cards with zero unwatched overlay clutter) (`TASK-0144`).

## Milestone 25 (Complete — PRs #246–#249): Half-Star Ratings (`0.5–5.0`) & Frictionless Post-Watch Composer (`PRD-0002`, `PRD-0003`, `PRD-0010`, `PRD-0013`, `US-0146`–`US-0149`, `TASK-0146`–`TASK-0149`)
- Upgrade `Rating` / `WatchEvent` / Alembic `0009` and library API to `0.5–5.0` half-star increments (`TASK-0146`), interactive `<StarRating>` + `4.5 ★` formatting parity (`TASK-0147`), and 10-bucket Bell Curve & Wrapped adaptation (`TASK-0148`).
- Surface `Format`, `Favorite`, and quick companion chips above the fold in `LogWatchModal`, add direct `Recommended by` attribution on watch log/edit, and offer 1-tap `Watched with [Recommender]` on Watchlist logs (`TASK-0149`).

## Milestone 26 (Complete — PRs #252–#255): Rich Per-Watch Context, Craft Chips & Historical Backfill (`PRD-0014`, `US-0150`–`US-0153`, `TASK-0150`–`TASK-0153`)
- Persist `watch_platform`, 8 curated `standout_aspects`, and `has_exact_date` (`Seen previously`) via Alembic `0010` and filter API (`TASK-0150`).
- Surface contextual platform chips, 8-chip craft palette, and undated toggle across `LogWatchModal`, cards, compact rows, bulk edits, and filters (`TASK-0151`), plus in-drawer watch editing and clickable credit/person pills (`TASK-0152`).
- Exclude undated backfills from streaks/heatmap/yearly Wrapped and add Platforms & Standout Craft Analytics (`TASK-0153`).

## Milestone 27 (Complete — PRs #258–#260): Personal Data Vault Export & Archive Hygiene (`PRD-0015`, `US-0154`–`US-0156`, `TASK-0154`–`TASK-0156`)
- Deliver 1-click JSON & CSV Personal Data Vault export in Account menu (`TASK-0154`), transactional People & Tag Vocabulary Manager (`TASK-0155`), and Missing Details backfill filters + Playwright E2E + Diataxis docs (`TASK-0156`).

## Milestone 28 (Complete — PRs #263–#265): Standalone Head-to-Head Movie Ranker & Leaderboard (`PRD-0016`, `US-0157`–`US-0159`, `TASK-0157`–`TASK-0159`)
- Deliver tier-seeded binary-insertion ranking engine (`TASK-0157`), duel & scoped leaderboard API endpoints (`TASK-0158`), and standalone `Rank` Duel Arena & `#1..#N` Leaderboard in `Movies` (`TASK-0159`).

## Milestone 29 (Complete — PR #268): Streamline Movie Input by Removing Platform Tracking (`PRD-0014`, `PRD-0015`, `US-0160`, `TASK-0160`)
- Remove `watch_platform` tracking from the watch composer, editors, filters, vocabulary, exports, analytics, and schema (`0012_drop_watch_platform`) while preserving `Theater | Home | Airplane` format, 8 craft chips, and undated backfills (`TASK-0160`).

## Milestone 30 (Complete — PR #271): Single-Row Desktop Library Toolbar & 1040px Cinema Shell (`PRD-0011`, `PRD-0013`, `PRD-0016`, `US-0161`, `TASK-0161`)
- Shorten view-mode chips to `Feed | List | Poster | Rank` / `Feed | List | Poster`, widen `.app-shell` to `1040px`, and scale desktop `ActivityHeatmap` cells proportionally (`TASK-0161`).

## Milestone 31 (Complete — PRs #275, #277, #279): Upstream Platform Alignment & Edge Hardening (`PRD-0017`, `US-0162`–`US-0164`, `TASK-0162`–`TASK-0164`)
- Adopt upstream `identity_client.build_bff_router` (`v0.4.0`), sync `platform-ci` rules & `static-revalidate-paths` (`v0.6.0`), and enable CloudFront `securityHeaders` + CSP (`v0.4.0`) in an isolated infra PR.

## Milestone 32 (Complete — PRs #281, #283, #285): Frontend API Modularization, Reactive Sync & Deduplication (`PRD-0017`, `US-0165`–`US-0167`, `TASK-0165`–`TASK-0167`)
- Split `web/src/api/client.ts` with `onLibraryMutated` cross-tab sync, extract `usePaginatedFeed` & `useInfiniteScrollSentinel`, and unify range selection, auto-save date, poster-wall tiles, and layout utilities.

## Milestone 33 (Complete — PRs #287, #289): Backend Bounded-Context Modularization & Read-Path Hygiene (`PRD-0017`, `US-0168`–`US-0169`, `TASK-0168`–`TASK-0169`)
- Centralize `ensure_rich_catalog_movie`, make steady-state `GET /rankings*` read-only, gate `v1-migration` off in production, and organize `src/library/` into `watches/`, `watchlist/`, `rankings/`, and `vault/` sub-packages.

## Milestone 34 (Complete — PRs #293, #295): OIDC Role Hardening & Local/E2E CSP Parity (`PRD-0008`, `PRD-0018`, `US-0088`, `US-0170`, `TASK-0113`, `TASK-0170`)
- Deploy `MovieRankingOidcRoleStack` to apply TASK-0088 least-privilege policies with 0 replacements (`TASK-0113`).
- Enforce Vite dev/preview and Playwright `cspGuard` parity with `infra/csp.json`, plus CI E2E timeout/retry headroom (`TASK-0170`).

## Milestone 35 (Complete — PRs #297, #299, #301): Analytics & Frontend Modularity and Lifecycle Archival (`PRD-0018`, `US-0171`–`US-0173`, `TASK-0171`–`TASK-0173`)
- Modularize `src/analytics/` into `dashboard/`, `drilldown/`, and `wrapped/` sub-packages and extract `drilldown/aggregation.py` (`TASK-0171`).
- Organize `web/src/components/` into feature directories (`common/`, `library/`, `watchlist/`, `analytics/`, `rankings/`, `wrapped/`) (`TASK-0172`).
- Document dormant `v1-migration` archival and verify production OpenAPI omission (`TASK-0173`).
