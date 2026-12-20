"""Hypothesis property tests for LibraryEntryAggregate and WatchRecord invariants."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest
from hypothesis import given
from hypothesis import strategies as st

from core.owner import OwnerId
from library.domain import LibraryEntryAggregate, Rating, WatchRecord

_RATING_STRAT = st.integers(min_value=1, max_value=5)
_BASE_DT = datetime(2025, 1, 1, tzinfo=UTC)
_DT_STRAT = st.integers(min_value=0, max_value=700).map(lambda d: _BASE_DT + timedelta(days=d))


@given(bad=st.one_of(st.integers(max_value=0), st.integers(min_value=6)))
def test_rating_rejects_out_of_bounds_values(bad: int) -> None:
    with pytest.raises(ValueError, match="between 1 and 5"):
        Rating(bad)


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
