# User Personas

Archetypes for Movie Ranking v2 (a ground-up rewrite; v1 personas intentionally not carried over).

---

## 1. Sam — The Owner & Cinephile (primary)
- **Role**: The sole end user and owner of the data. Represents the project owner.
- **Context**: Has already rated many movies in v1. Uses the app on phone and laptop, usually right after watching something (~1x/week average, ~1x/day max).
- **Primary need**: A **tracker of movies I've seen** with watch dates (`watched_at`) and `1–5` ratings, including rewatches over time, via a *simple, near-instant input mechanism* (search, tap, rate). Per-watch notes and custom tags are future interests (`PRD-0010`), not MVP blockers.
- **Secondary need**: **Deep analytics** over viewing history (activity timeline by watch date, rewatches, genres, rating distribution, stats).
- **Pain Points**:
  - Tedious entry that discourages logging.
  - Losing years of existing ratings during a rewrite or losing earlier watch dates when rewatching.
  - Managing yet another set of credentials.
- **Goals**:
  - Log a movie with its watch date and rating in under 10 seconds.
  - Record rewatches without overwriting previous watch dates or ratings.
  - Trust that all v1 ratings are migrated intact and sign in seamlessly via the central identity service.
- **Success signals**: Quick-add under ~10 seconds; migrated counts match v1 exactly; analytics answer questions without export.

---

## 2. Quinn — The UX/UI Designer
- **Role**: Owns interaction design, visual language and accessibility.
- **Pain Points**:
  - Inconsistent components, ad hoc styling and slow multi-step flows.
  - Desktop-first layouts that are awkward on mobile.
  - Jarring blank states during serverless cold wakes.
- **Goals**:
  - A small design-token system and reusable components.
  - Mobile-first quick-add, graceful cold-wake skeleton feedback, and WCAG AA accessibility.
  - Analytics that are legible and scannable, not dense dashboards.
- **Success signals**: Keyboard and screen-reader paths pass automated a11y checks; quick-add takes minimal taps; tokens are the single source of styling.

---

## 3. Dev — The Developer Experience Engineer
- **Role**: Keeps the inner loop fast for humans and agents.
- **Pain Points**:
  - Multi-step setup and undocumented prerequisites.
  - Needing a deployed identity service to sign in locally.
  - Slow or flaky tests; real network calls to TMDB.
- **Goals**:
  - Clone to running app (with sign-in and seed data) in **under a couple of minutes** via one command (`scripts/dev.py up`) on non-conflicting ports (`5173` web, `8100` API, `8000` identity sandbox).
  - Sibling `../identity-service` sandbox integration plus a fast offline `LocalIssuer` mode.
  - Fast hot-reload and deterministic, offline-capable tests.
- **Success signals**: `dev.py up` works on a clean machine; `dev.py doctor --json` pinpoints problems; preflight runs locally exactly as in CI.

---

## 4. Robin — The AI Guardrails & Evaluation Reviewer
- **Role**: Evaluates and gates what AI agents generate before it merges.
- **Pain Points**:
  - Plausible-looking code that passes mocked tests but fails in reality.
  - Large, opaque diffs; specs drifting from code.
  - Unclear evidence that a change meets its acceptance criteria.
- **Goals**:
  - Strict preflight (lint, types, tests, invariants, supply chain, secret scanning) on every change.
  - Blackbox frontdoor and BDD tests as acceptance evidence.
  - Traceability from persona to PRD to story to task to commit; small, single-purpose PRs.
- **Success signals**: Nothing merges with a red preflight; every story has an executable scenario; evaluation evidence is reviewable in the PR.
