"""Hypothesis property and boundary tests for library enrichment, tags, and vocabulary."""

from __future__ import annotations

from datetime import UTC, datetime

import pytest
from hypothesis import given
from hypothesis import strategies as st

from core.owner import OwnerId
from library.domain import (
    MAX_COMPANION_LEN,
    MAX_WATCH_PLATFORM_LEN,
    MAX_WATCHED_WITH,
    VALID_STANDOUT_ASPECTS,
    VALID_WATCH_FORMATS,
    LibraryEntryAggregate,
    WatchRecord,
    aggregate_platforms,
    aggregate_vocabulary,
    merge_entry_tags,
    merge_standout_aspects,
    merge_watched_with,
    normalize_entry_tags,
    normalize_standout_aspects,
    normalize_watch_format,
    normalize_watch_notes,
    normalize_watch_platform,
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


@given(
    raw=st.lists(
        st.sampled_from([*VALID_STANDOUT_ASPECTS, "VISUALS", "  score ", ""]),
        max_size=10,
    )
)
def test_normalize_standout_aspects_canonical_order_and_idempotent(raw: list[str]) -> None:
    norm = normalize_standout_aspects(raw)
    assert len(norm) == len(set(norm))
    assert normalize_standout_aspects(norm) == norm
    indices = [VALID_STANDOUT_ASPECTS.index(a) for a in norm]
    assert indices == sorted(indices)
    assert merge_standout_aspects(norm, raw) == norm


@given(raw=st.text(min_size=0, max_size=64))
def test_normalize_watch_platform_bounds(raw: str) -> None:
    collapsed = " ".join(raw.strip().split())
    if len(collapsed) > MAX_WATCH_PLATFORM_LEN:
        with pytest.raises(ValueError, match="cannot exceed"):
            normalize_watch_platform(raw)
    else:
        assert normalize_watch_platform(raw) == (collapsed or None)


@given(
    rows=st.lists(
        st.one_of(st.none(), st.sampled_from(["Netflix", "netflix", "IMAX", "Max", "   "])),
        max_size=8,
    )
)
def test_aggregate_platforms_invariants(rows: list[str | None]) -> None:
    agg = aggregate_platforms(rows)
    assert all(cnt >= 1 for _, cnt in agg)
    assert len({name.lower() for name, _ in agg}) == len(agg)
    assert [name for name, _ in agg] == [
        name for name, _ in sorted(agg, key=lambda kv: (-kv[1], kv[0].lower(), kv[0]))
    ]


def test_rich_watch_context_boundaries_and_edit_watch() -> None:
    assert normalize_standout_aspects(None) == ()
    assert normalize_watch_platform(None) is None and normalize_watch_platform("   ") is None
    assert normalize_watch_platform("  Dolby   Cinema ") == "Dolby Cinema"
    with pytest.raises(ValueError, match="Unsupported standout_aspect"):
        normalize_standout_aspects(["bad-aspect"])

    w = WatchRecord(
        id="w1",
        watched_at=datetime(2026, 1, 1, tzinfo=UTC),
        rating=4.5,
        watch_platform=" IMAX ",
        standout_aspects=("ending", "direction"),
        has_exact_date=False,
    )
    assert w.watch_platform == "IMAX"
    assert w.standout_aspects == ("direction", "ending")
    assert w.has_exact_date is False

    entry = LibraryEntryAggregate.create_initial(
        entry_id="e1", owner_id=OwnerId("usr_1"), movie_id="m1", watch=w
    )
    preserved = entry.edit_watch("w1", rating=5.0)
    assert preserved.watches[0].watch_platform == "IMAX"
    assert preserved.watches[0].standout_aspects == ("direction", "ending")
    assert preserved.watches[0].has_exact_date is False

    edited = entry.edit_watch(
        "w1",
        watch_platform="  ",
        watch_platform_provided=True,
        standout_aspects=["visuals"],
        has_exact_date=True,
    )
    assert edited.watches[0].watch_platform is None
    assert edited.watches[0].standout_aspects == ("visuals",)
    assert edited.watches[0].has_exact_date is True
