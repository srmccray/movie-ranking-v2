"""Hypothesis property and boundary tests for library enrichment, tags, and vocabulary."""

from __future__ import annotations

import pytest
from hypothesis import given
from hypothesis import strategies as st

from library.domain import (
    MAX_COMPANION_LEN,
    MAX_WATCHED_WITH,
    VALID_WATCH_FORMATS,
    aggregate_vocabulary,
    merge_entry_tags,
    merge_watched_with,
    normalize_entry_tags,
    normalize_watch_format,
    normalize_watch_notes,
    normalize_watched_with,
)


@given(
    existing=st.lists(st.sampled_from(["imax", "sci-fi", "rewatch", ""]), max_size=5),
    additions=st.lists(st.sampled_from(["IMAX", "noir", "sci-fi"]), max_size=4),
)
def test_merge_entry_tags_and_watched_with_idempotent_dedup(
    existing: list[str], additions: list[str]
) -> None:
    merged_tags = merge_entry_tags(existing, additions)
    assert len(merged_tags) == len(set(merged_tags))
    assert merge_entry_tags(merged_tags, additions) == merged_tags

    merged_crew = merge_watched_with(existing, additions)
    assert len(merged_crew) == len({c.lower() for c in merged_crew})
    assert merge_watched_with(merged_crew, additions) == merged_crew


@given(fmt=st.sampled_from(sorted(VALID_WATCH_FORMATS)))
def test_normalize_watch_format_accepts_valid_variants(fmt: str) -> None:
    assert normalize_watch_format(f"  {fmt.upper()}  ") == fmt


@given(
    bad=st.text(min_size=1, max_size=24).filter(
        lambda s: s.strip().lower() not in VALID_WATCH_FORMATS
    )
)
def test_normalize_watch_format_rejects_invalid(bad: str) -> None:
    if bad.strip():
        with pytest.raises(ValueError, match="Unsupported watch_format"):
            normalize_watch_format(bad)


@given(note=st.text(min_size=0, max_size=1200))
def test_normalize_watch_notes_bounds(note: str) -> None:
    stripped = note.strip()
    if len(stripped) > 1000:
        with pytest.raises(ValueError, match="cannot exceed 1000"):
            normalize_watch_notes(note)
    else:
        assert normalize_watch_notes(note) == (stripped or None)


@given(
    tags=st.lists(
        st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789 -_", min_size=1, max_size=20),
        min_size=0,
        max_size=10,
    )
)
def test_normalize_entry_tags_idempotent_and_deduplicated(tags: list[str]) -> None:
    normalized = normalize_entry_tags(tags)
    assert len(normalized) == len(set(normalized))
    assert normalize_entry_tags(normalized) == normalized


@given(
    st.lists(
        st.text(min_size=0, max_size=MAX_COMPANION_LEN).filter(
            lambda s: len(" ".join(s.strip().split())) <= MAX_COMPANION_LEN
        ),
        max_size=MAX_WATCHED_WITH,
    )
)
def test_normalize_watched_with_invariants(raw: list[str]) -> None:
    normalized = normalize_watched_with(raw)
    assert len(normalized) <= MAX_WATCHED_WITH
    assert all(0 < len(item) <= MAX_COMPANION_LEN for item in normalized)
    lowered = [item.lower() for item in normalized]
    assert len(lowered) == len(set(lowered))
    assert normalize_watched_with(normalized) == normalized


@given(
    tag_rows=st.lists(
        st.lists(st.sampled_from(["sci-fi", "Date Night", "classic", "comfort"]), max_size=4),
        max_size=6,
    ),
    comp_rows=st.lists(
        st.lists(st.sampled_from(["Alice", "alice", "Bob", "Carol"]), max_size=4),
        max_size=6,
    ),
)
def test_aggregate_vocabulary_invariants(
    tag_rows: list[list[str]],
    comp_rows: list[list[str]],
) -> None:
    tags, comps = aggregate_vocabulary(tag_rows, comp_rows)
    assert all(cnt >= 1 for _, cnt in tags)
    assert all(cnt >= 1 for _, cnt in comps)
    assert [t for t, _ in tags] == [t for t, _ in sorted(tags, key=lambda kv: (-kv[1], kv[0]))]
    assert len({c.lower() for c, _ in comps}) == len(comps)
    assert [c for c, _ in comps] == [
        c for c, _ in sorted(comps, key=lambda kv: (-kv[1], kv[0].lower(), kv[0]))
    ]


def test_enrichment_normalization_and_vocabulary_boundaries() -> None:
    assert normalize_watch_format("   ") is None and normalize_watch_format(None) is None
    assert normalize_watch_notes("   ") is None and normalize_watch_notes(None) is None
    assert normalize_entry_tags(["   ", "___"]) == ()
    assert merge_entry_tags(None, None) == () and merge_watched_with(None, None) == ()
    assert merge_entry_tags(["a"], None) == ("a",) and merge_watched_with(None, ["Alice"]) == (
        "Alice",
    )
    with pytest.raises(ValueError, match="slug characters"):
        normalize_entry_tags(["x" * 33])
    with pytest.raises(ValueError, match="more than 12"):
        normalize_entry_tags([f"tag-{i}" for i in range(13)])
    with pytest.raises(ValueError, match="12"):
        merge_entry_tags([f"t{i}" for i in range(10)], ["x1", "x2", "x3"])
    with pytest.raises(ValueError, match="12"):
        merge_watched_with([f"p{i}" for i in range(10)], ["A", "B", "C"])

    assert normalize_watched_with(None) == () and normalize_watched_with(["   ", ""]) == ()
    assert normalize_watched_with(["  Alice   Smith  ", "alice smith", "Bob"]) == (
        "Alice Smith",
        "Bob",
    )
    assert normalize_watched_with(["a" * MAX_COMPANION_LEN]) == ("a" * MAX_COMPANION_LEN,)
    with pytest.raises(ValueError, match="cannot exceed"):
        normalize_watched_with(["x" * (MAX_COMPANION_LEN + 1)])
    assert len(normalize_watched_with([f"Friend {i}" for i in range(MAX_WATCHED_WITH)])) == 12
    with pytest.raises(ValueError, match="more than"):
        normalize_watched_with([f"Friend {i}" for i in range(MAX_WATCHED_WITH + 1)])

    tags, comps = aggregate_vocabulary(
        [["Date Night", "date-night", "sci-fi"], ["sci-fi"]],
        [[" Alice ", "alice", "Bob"], ["ALICE"]],
    )
    assert tags == (("sci-fi", 2), ("date-night", 1))
    assert comps == (("Alice", 2), ("Bob", 1))
