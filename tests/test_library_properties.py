"""Hypothesis property tests for LibraryEntryAggregate and WatchRecord invariants."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta, timezone

import pytest
from hypothesis import given
from hypothesis import strategies as st

from core.owner import OwnerId
from library.domain import (
    VALID_WATCH_FORMATS,
    LibraryEntryAggregate,
    Rating,
    WatchRecord,
    merge_entry_tags,
    merge_watched_with,
    normalize_entry_tags,
    normalize_utc,
    normalize_watch_format,
    normalize_watch_notes,
    normalize_watched_with,
)

_RATING_STRAT = st.integers(min_value=1, max_value=5)
_BASE_DT = datetime(2025, 1, 1, tzinfo=UTC)
_DT_STRAT = st.integers(min_value=0, max_value=700).map(lambda d: _BASE_DT + timedelta(days=d))


@given(bad=st.one_of(st.integers(max_value=0), st.integers(min_value=6)))
def test_rating_rejects_out_of_bounds_values(bad: int) -> None:
    with pytest.raises(ValueError, match="between 1 and 5"):
        Rating(bad)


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


def test_merge_tags_and_companions_none_and_limit_overflow() -> None:
    assert merge_entry_tags(None, None) == ()
    assert merge_watched_with(None, None) == ()
    assert merge_entry_tags(["a"], None) == ("a",)
    assert merge_watched_with(None, ["Alice"]) == ("Alice",)
    with pytest.raises(ValueError, match="12"):
        merge_entry_tags([f"t{i}" for i in range(10)], ["x1", "x2", "x3"])
    with pytest.raises(ValueError, match="12"):
        merge_watched_with([f"p{i}" for i in range(10)], ["A", "B", "C"])


@given(
    events=st.lists(
        st.tuples(_DT_STRAT, _RATING_STRAT),
        min_size=1,
        max_size=8,
    )
)
def test_aggregate_preserves_watch_count_and_latest_rating(
    events: list[tuple[datetime, int]],
) -> None:
    owner = OwnerId("usr_prop")
    records = [
        WatchRecord(id=f"w_{idx}", watched_at=dt, rating=rating)
        for idx, (dt, rating) in enumerate(events)
    ]
    agg = LibraryEntryAggregate.create_initial(
        entry_id="ent_1",
        owner_id=owner,
        movie_id="mov_1",
        watch=records[0],
    )
    for rec in records[1:]:
        agg = agg.record_watch(rec)

    assert agg.watch_count == len(records)
    expected_latest = max(records, key=lambda r: (r.watched_at, r.id))
    assert agg.current_rating == expected_latest.rating
    assert agg.last_watched_at == expected_latest.watched_at
    assert agg.first_watched_at == min(r.watched_at for r in records)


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


def test_enrichment_edge_cases_and_aggregate_preservation() -> None:
    assert normalize_watch_format("   ") is None
    assert normalize_watch_format(None) is None
    assert normalize_watch_notes("   ") is None
    assert normalize_watch_notes(None) is None
    assert normalize_entry_tags(["   ", "___"]) == ()
    with pytest.raises(ValueError, match="slug characters"):
        normalize_entry_tags(["x" * 33])
    with pytest.raises(ValueError, match="more than 12"):
        normalize_entry_tags([f"tag-{i}" for i in range(13)])
    assert normalize_watched_with(None) == ()
    assert normalize_watched_with(["   ", ""]) == ()
    assert normalize_watched_with(["  Alice   Smith  ", "alice smith", "Bob"]) == (
        "Alice Smith",
        "Bob",
    )
    assert normalize_watched_with(["a" * 32]) == ("a" * 32,)
    with pytest.raises(ValueError, match="cannot exceed 32"):
        normalize_watched_with(["x" * 33])
    assert len(normalize_watched_with([f"Friend {i}" for i in range(12)])) == 12
    with pytest.raises(ValueError, match="more than 12"):
        normalize_watched_with([f"Friend {i}" for i in range(13)])

    w_comp = WatchRecord(id="w_c", watched_at=_BASE_DT, rating=4, watched_with=("Alice",))
    agg_comp = LibraryEntryAggregate.create_initial(
        entry_id="e_c", owner_id=OwnerId("usr_sam"), movie_id="m_c", watch=w_comp
    )
    assert agg_comp.edit_watch("w_c", rating=5).watches[0].watched_with == ("Alice",)
    assert agg_comp.edit_watch("w_c", watched_with=["Bob"]).watches[0].watched_with == ("Bob",)

    w1 = WatchRecord(
        id="w1",
        watched_at=_BASE_DT,
        rating=5,
        notes="  Great sound  ",
        would_not_rewatch=True,
        watch_format="theater",
    )
    assert w1.notes == "Great sound"
    assert w1.would_not_rewatch is True
    assert w1.watch_format == "theater"

    agg = LibraryEntryAggregate.create_initial(
        entry_id="e1",
        owner_id=OwnerId("usr_1"),
        movie_id="m1",
        watch=w1,
        is_favorite=True,
        tags=("Sci-Fi", "IMAX"),
    )
    assert agg.is_favorite is True
    assert agg.tags == ("sci-fi", "imax")

    w2 = WatchRecord(id="w2", watched_at=_BASE_DT + timedelta(days=1), rating=4)
    agg2 = agg.record_watch(w2)
    assert agg2.is_favorite is True
    assert agg2.tags == ("sci-fi", "imax")

    agg3 = agg2.edit_watch("w1", rating=3)
    edited_w1 = next(w for w in agg3.watches if w.id == "w1")
    assert edited_w1.notes == "Great sound"
    assert edited_w1.would_not_rewatch is True
    assert edited_w1.watch_format == "theater"
    assert agg3.is_favorite is True
    assert agg3.tags == ("sci-fi", "imax")

    agg4 = agg3.remove_watch("w2")
    assert agg4 is not None
    assert agg4.is_favorite is True
    assert agg4.tags == ("sci-fi", "imax")


@given(
    r1=_RATING_STRAT,
    r2=_RATING_STRAT,
    edited_rating=_RATING_STRAT,
)
def test_edit_watch_never_changes_watch_count(r1: int, r2: int, edited_rating: int) -> None:
    owner = OwnerId("usr_prop")
    w1 = WatchRecord(id="w1", watched_at=_BASE_DT, rating=r1)
    w2 = WatchRecord(id="w2", watched_at=_BASE_DT + timedelta(days=10), rating=r2)
    agg = LibraryEntryAggregate.create_initial(
        entry_id="ent_1", owner_id=owner, movie_id="mov_1", watch=w1
    ).record_watch(w2)

    edited = agg.edit_watch("w1", rating=edited_rating)
    assert edited.watch_count == 2
    assert edited.current_rating == r2
    assert next(w for w in edited.watches if w.id == "w1").rating == edited_rating

    after_remove = edited.remove_watch("w2")
    assert after_remove is not None
    assert after_remove.watch_count == 1
    assert after_remove.current_rating == edited_rating
    assert after_remove.remove_watch("w1") is None


def test_library_domain_boundaries_and_error_paths() -> None:
    naive = datetime(2026, 1, 1, 12, 0)
    assert normalize_utc(naive).tzinfo == UTC
    est = timezone(timedelta(hours=-5))
    assert normalize_utc(datetime(2026, 1, 1, 12, 0, tzinfo=est)).hour == 17

    assert Rating(1).value == 1 and Rating(5).value == 5
    with pytest.raises(ValueError):
        Rating(True)  # type: ignore[arg-type]

    owner = OwnerId("usr_edge")
    w1 = WatchRecord(id="w1", watched_at=naive, rating=3)
    with pytest.raises(ValueError):
        WatchRecord(id=" ", watched_at=naive, rating=3)
    with pytest.raises(ValueError):
        LibraryEntryAggregate(id=" ", owner_id=owner, movie_id="m1", watches=(w1,))
    with pytest.raises(ValueError):
        LibraryEntryAggregate(id="e1", owner_id=owner, movie_id=" ", watches=(w1,))
    with pytest.raises(ValueError):
        LibraryEntryAggregate(id="e1", owner_id=owner, movie_id="m1", watches=())

    agg = LibraryEntryAggregate.create_initial(
        entry_id="e1", owner_id=owner, movie_id="m1", watch=w1
    )
    with pytest.raises(ValueError, match="Duplicate"):
        agg.record_watch(w1)
    with pytest.raises(KeyError):
        agg.edit_watch("missing", rating=4)
    with pytest.raises(KeyError):
        agg.remove_watch("missing")
    moved = agg.edit_watch("w1", watched_at=datetime(2026, 2, 1, tzinfo=UTC))
    assert moved.watches[0].rating == 3 and moved.last_watched_at.month == 2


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
    from library.domain import aggregate_vocabulary

    tags, comps = aggregate_vocabulary(tag_rows, comp_rows)
    assert all(cnt >= 1 for _, cnt in tags)
    assert all(cnt >= 1 for _, cnt in comps)
    assert [t for t, _ in tags] == [t for t, _ in sorted(tags, key=lambda kv: (-kv[1], kv[0]))]
    assert len({c.lower() for c, _ in comps}) == len(comps)
    assert [c for c, _ in comps] == [
        c for c, _ in sorted(comps, key=lambda kv: (-kv[1], kv[0].lower(), kv[0]))
    ]


def test_watched_with_and_aggregate_vocabulary_boundaries() -> None:
    from library.domain import (
        MAX_COMPANION_LEN,
        MAX_WATCHED_WITH,
        aggregate_vocabulary,
        normalize_watched_with,
    )

    assert normalize_watched_with(None) == ()
    assert normalize_watched_with([" ", "  Alice   Smith ", "alice smith", "Bob"]) == (
        "Alice Smith",
        "Bob",
    )
    with pytest.raises(ValueError, match="cannot exceed"):
        normalize_watched_with(["a" * (MAX_COMPANION_LEN + 1)])
    with pytest.raises(ValueError, match="more than"):
        normalize_watched_with([f"P{i}" for i in range(MAX_WATCHED_WITH + 1)])

    tags, comps = aggregate_vocabulary(
        [["Date Night", "date-night", "sci-fi"], ["sci-fi"]],
        [[" Alice ", "alice", "Bob"], ["ALICE"]],
    )
    assert tags == (("sci-fi", 2), ("date-night", 1))
    assert comps == (("Alice", 2), ("Bob", 1))


@given(
    new_rating=st.integers(min_value=1, max_value=5),
    watch_format=st.sampled_from(["theater", "home", "airplane", None]),
    is_favorite=st.booleans(),
    would_not_rewatch=st.booleans(),
)
def test_edit_watch_normalizes_full_enrichment_invariants(
    new_rating: int,
    watch_format: str | None,
    is_favorite: bool,
    would_not_rewatch: bool,
) -> None:
    from catalog.domain import resolve_genre_names

    owner = OwnerId("usr_edit")
    base = LibraryEntryAggregate.create_initial(
        entry_id="e1",
        owner_id=owner,
        movie_id="m1",
        watch=WatchRecord(
            id="w1",
            watched_at=datetime(2026, 1, 1, tzinfo=UTC),
            rating=3,
        ),
    )
    edited = base.edit_watch(
        "w1",
        rating=new_rating,
        notes="  Tight pacing  ",
        notes_provided=True,
        would_not_rewatch=would_not_rewatch,
        watch_format=watch_format,
        watch_format_provided=True,
        watched_with=[" Alice ", "alice"],
        is_favorite=is_favorite,
        tags=["Sci Fi", "sci-fi"],
    )
    assert edited.watch_count == 1
    assert edited.current_rating == new_rating
    assert edited.is_favorite is is_favorite
    assert edited.tags == ("sci-fi",)
    assert edited.watches[0].notes == "Tight pacing"
    assert edited.watches[0].watch_format == watch_format
    assert edited.watches[0].would_not_rewatch is would_not_rewatch
    assert edited.watches[0].watched_with == ("Alice",)
    assert resolve_genre_names([878, 99999]) == ["Science Fiction", "Genre 99999"]
