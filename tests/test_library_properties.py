"""Hypothesis property tests for LibraryEntryAggregate and WatchRecord invariants."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta, timezone

import pytest
from hypothesis import given
from hypothesis import strategies as st

from catalog.domain import resolve_genre_names
from core.owner import OwnerId
from library.watches.domain import (
    LibraryEntryAggregate,
    Rating,
    WatchRecord,
    normalize_utc,
)

_RATING_STRAT = st.sampled_from([step / 2.0 for step in range(1, 11)])
_BASE_DT = datetime(2025, 1, 1, tzinfo=UTC)
_DT_STRAT = st.integers(min_value=0, max_value=700).map(lambda d: _BASE_DT + timedelta(days=d))


@given(
    bad=st.one_of(
        st.integers(max_value=0),
        st.integers(min_value=6),
        st.floats(min_value=0.6, max_value=4.9).filter(lambda x: abs(x * 2 - round(x * 2)) > 1e-6),
        st.just(True),
    )
)
def test_rating_rejects_out_of_bounds_values(bad: int | float | bool) -> None:
    with pytest.raises(ValueError):
        Rating(bad)  # type: ignore[arg-type]


@given(
    events=st.lists(
        st.tuples(_DT_STRAT, _RATING_STRAT),
        min_size=1,
        max_size=8,
    )
)
def test_aggregate_preserves_watch_count_and_latest_rating(
    events: list[tuple[datetime, float]],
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


@given(
    r1=_RATING_STRAT,
    r2=_RATING_STRAT,
    edited_rating=_RATING_STRAT,
)
def test_edit_watch_never_changes_watch_count(r1: float, r2: float, edited_rating: float) -> None:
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


@given(
    new_rating=_RATING_STRAT,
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
    owner = OwnerId("usr_edit")
    base = LibraryEntryAggregate.create_initial(
        entry_id="e1",
        owner_id=owner,
        movie_id="m1",
        watch=WatchRecord(id="w1", watched_at=datetime(2026, 1, 1, tzinfo=UTC), rating=3),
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


def test_aggregate_preservation_and_error_paths() -> None:
    naive = datetime(2026, 1, 1, 12, 0)
    assert normalize_utc(naive).tzinfo == UTC
    est = timezone(timedelta(hours=-5))
    assert normalize_utc(datetime(2026, 1, 1, 12, 0, tzinfo=est)).hour == 17

    assert Rating(1).value == 1 and Rating(5).value == 5
    with pytest.raises(ValueError):
        Rating(True)  # type: ignore[arg-type]

    owner = OwnerId("usr_edge")
    w1 = WatchRecord(
        id="w1",
        watched_at=naive,
        rating=5,
        notes="  Great sound  ",
        would_not_rewatch=True,
        watch_format="theater",
        watched_with=("Alice",),
    )
    assert (
        w1.notes == "Great sound" and w1.would_not_rewatch is True and w1.watch_format == "theater"
    )

    with pytest.raises(ValueError):
        WatchRecord(id=" ", watched_at=naive, rating=3)
    with pytest.raises(ValueError):
        LibraryEntryAggregate(id=" ", owner_id=owner, movie_id="m1", watches=(w1,))
    with pytest.raises(ValueError):
        LibraryEntryAggregate(id="e1", owner_id=owner, movie_id=" ", watches=(w1,))
    with pytest.raises(ValueError):
        LibraryEntryAggregate(id="e1", owner_id=owner, movie_id="m1", watches=())

    agg = LibraryEntryAggregate.create_initial(
        entry_id="e1", owner_id=owner, movie_id="m1", watch=w1, is_favorite=True, tags=("Sci-Fi",)
    )
    with pytest.raises(ValueError, match="Duplicate"):
        agg.record_watch(w1)
    with pytest.raises(KeyError):
        agg.edit_watch("missing", rating=4)
    with pytest.raises(KeyError):
        agg.remove_watch("missing")

    w2 = WatchRecord(id="w2", watched_at=_BASE_DT + timedelta(days=1), rating=4)
    agg2 = agg.record_watch(w2)
    agg3 = agg2.edit_watch("w1", rating=3)
    edited_w1 = next(w for w in agg3.watches if w.id == "w1")
    assert edited_w1.notes == "Great sound" and edited_w1.watched_with == ("Alice",)
    assert agg3.edit_watch("w1", watched_with=["Bob"]).watches[0].watched_with == ("Bob",)
    assert agg3.is_favorite is True and agg3.tags == ("sci-fi",)
    agg4 = agg3.remove_watch("w2")
    assert agg4 is not None and agg4.is_favorite is True and agg4.tags == ("sci-fi",)
    moved = agg.edit_watch("w1", watched_at=datetime(2026, 2, 1, tzinfo=UTC))
    assert moved.watches[0].rating == 5 and moved.last_watched_at.month == 2
