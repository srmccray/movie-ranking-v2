---
id: '0155'
title: "Transactional people and tag vocabulary rename/merge/delete API and Account manager flyout"
status: Complete
prs:
  - "#259"
created: 2026-12-27
persona: Sam
target_bc: library
dependencies:
  - TASK-0154
governing_adrs:
  - ADR-0002
  - ADR-0003
  - ADR-0007
  - ADR-0009
governing_prds:
  - PRD-0015
governing_stories:
  - US-0155
---

# TASK-0155: Transactional people and tag vocabulary rename/merge/delete API and Account manager flyout

## Summary
Let Sam rename, merge, or delete people (`watched_with`, `recommended_by`) and tags (`library.tags`, `watchlist.tags`) atomically across the entire library:

1. **Domain & API (`src/library/domain.py`, `src/library/vocabulary_router.py`)**: Pure token replacement/removal helpers + `POST /api/v1/library/vocabulary/rename` and `POST /api/v1/library/vocabulary/delete`.
2. **Vocabulary Manager Flyout (`web/src/components/VocabularyManagerDrawer.tsx`, `TopNavBar.tsx`)**: Accessible Account popover entry opening a `<DrawerShell>` flyout with search, counts, inline rename/merge, and two-step delete.

## Generative Property Invariants & Mutation Testing Scope
- Token rewrite domain helpers verified with Hypothesis `@given` and `mutmut` (`>=80%` kill score); Vitest UI coverage.

## Definition of Done
1. Renaming or deleting tokens updates `Movies` and `Watchlist` atomically without duplicates and passes preflight + `mutmut >=80%`.
