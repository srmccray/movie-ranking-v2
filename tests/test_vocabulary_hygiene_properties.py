"""Hypothesis property tests for People & Tag vocabulary rewrite helpers (PRD-0015, TASK-0155)."""

from __future__ import annotations

import pytest
from hypothesis import given
from hypothesis import strategies as st

from library.watches.domain import (
    MAX_ENTRY_TAGS,
    MAX_WATCHED_WITH,
    delete_entry_tag,
    delete_person_token,
    normalize_entry_tags,
    normalize_watched_with,
    rename_entry_tag,
    rename_person_token,
)

_TAG_POOL = ["sci-fi", "scifi", "imax", "comfort-movie", "noir", "classic"]
_PERSON_POOL = ["alice", "Alice", "Ally", "Bob", "Maya", "Sam"]


@given(
    existing=st.lists(st.sampled_from(_TAG_POOL), max_size=8),
    source=st.sampled_from(_TAG_POOL),
    target=st.sampled_from(_TAG_POOL),
)
def test_rename_and_delete_entry_tag_invariants(
    existing: list[str],
    source: str,
    target: str,
) -> None:
    norm_existing = normalize_entry_tags(existing)
    renamed, changed = rename_entry_tag(norm_existing, source, target)
    assert len(renamed) <= MAX_ENTRY_TAGS
    assert len(set(renamed)) == len(renamed)
    assert changed == (renamed != norm_existing)
    if source in norm_existing and source != target:
        assert source not in renamed
        assert target in renamed
    else:
        assert renamed == norm_existing

    deleted, del_changed = delete_entry_tag(renamed, target)
    assert target not in deleted
    assert del_changed == (target in renamed)


@given(
    existing=st.lists(st.sampled_from(_PERSON_POOL), max_size=8),
    source=st.sampled_from(_PERSON_POOL),
    target=st.sampled_from(_PERSON_POOL),
)
def test_rename_and_delete_person_token_invariants(
    existing: list[str],
    source: str,
    target: str,
) -> None:
    norm_existing = normalize_watched_with(existing)
    renamed, changed = rename_person_token(norm_existing, source, target)
    assert len(renamed) <= MAX_WATCHED_WITH
    assert len({p.lower() for p in renamed}) == len(renamed)
    assert changed == (renamed != norm_existing)
    if source != target and any(p.lower() == source.lower() for p in norm_existing):
        assert target in renamed
        if source.lower() != target.lower():
            assert not any(p.lower() == source.lower() for p in renamed)
    else:
        assert renamed == norm_existing

    deleted, del_changed = delete_person_token(renamed, target)
    assert not any(p.lower() == target.lower() for p in deleted)
    assert del_changed == any(p.lower() == target.lower() for p in renamed)


def test_vocabulary_rewrite_case_only_and_validation_edge_cases() -> None:
    assert rename_person_token(("alice", "Bob"), "alice", "Alice") == (("Alice", "Bob"), True)
    assert rename_person_token(("Alice", "Ally"), "Ally", "Alice") == (("Alice",), True)
    assert rename_person_token(("Ally", "Alice"), "Ally", "Alice") == (("Alice",), True)
    assert rename_entry_tag(("scifi", "sci-fi"), "scifi", "sci-fi") == (("sci-fi",), True)

    with pytest.raises(ValueError, match="non-empty"):
        rename_entry_tag(("sci-fi",), "   ", "noir")
    with pytest.raises(ValueError, match="non-empty"):
        delete_person_token(("Alice",), "   ")
