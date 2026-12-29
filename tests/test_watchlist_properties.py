"""Hypothesis property-based tests for WatchlistEntryAggregate (US-0135, ADR-0009)."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pytest
from hypothesis import given
from hypothesis import strategies as st

from core.owner import OwnerId
from library.watches.domain import MAX_ENTRY_TAGS, MAX_WATCH_NOTES_LEN, MAX_WATCHED_WITH
from library.watchlist.domain import WatchlistEntryAggregate

_VALID_TAGS = st.lists(st.from_regex(r"[a-z0-9][a-z0-9-]{0,12}", fullmatch=True), max_size=6)
_VALID_PEOPLE = st.lists(
    st.text(
        alphabet=st.characters(whitelist_categories=("Ll", "Lu", "Nd"), whitelist_characters=" "),
        min_size=1,
        max_size=18,
    ).filter(lambda s: bool(s.strip())),
    max_size=6,
)
_DT = st.datetimes(
    min_value=datetime(2020, 1, 1),
    max_value=datetime(2027, 12, 31),
)


@given(
    rec_at=_DT,
    rec_by=_VALID_PEOPLE,
    tags=_VALID_TAGS,
    notes=st.one_of(st.none(), st.text(max_size=80)),
)
def test_watchlist_create_normalizes_and_bounds_fields(
    rec_at: datetime,
    rec_by: list[str],
    tags: list[str],
    notes: str | None,
) -> None:
    agg = WatchlistEntryAggregate.create(
        watchlist_id="wl-1",
        owner_id=OwnerId("usr_sam"),
        movie_id="mov-1",
        recommended_at=rec_at,
        recommended_by=rec_by,
        tags=tags,
        notes=notes,
    )
    assert agg.recommended_at.tzinfo == UTC
    assert len(agg.recommended_by) <= MAX_WATCHED_WITH
    assert len({p.lower() for p in agg.recommended_by}) == len(agg.recommended_by)
    assert len(agg.tags) <= MAX_ENTRY_TAGS
    assert len(set(agg.tags)) == len(agg.tags)
    if agg.notes is not None:
        assert agg.notes == agg.notes.strip()
        assert len(agg.notes) <= MAX_WATCH_NOTES_LEN


@given(
    rec_at=_DT,
    first_people=_VALID_PEOPLE,
    second_people=_VALID_PEOPLE,
    first_tags=_VALID_TAGS,
    second_tags=_VALID_TAGS,
)
def test_watchlist_merge_recommendation_preserves_and_unions(
    rec_at: datetime,
    first_people: list[str],
    second_people: list[str],
    first_tags: list[str],
    second_tags: list[str],
) -> None:
    agg = WatchlistEntryAggregate.create(
        watchlist_id="wl-1",
        owner_id=OwnerId("usr_sam"),
        movie_id="mov-1",
        recommended_at=rec_at,
        recommended_by=first_people[:4],
        tags=first_tags[:4],
        notes="Original note",
    )
    merged = agg.merge_recommendation(
        recommended_at=rec_at + timedelta(days=2),
        recommended_by=second_people[:4],
        tags=second_tags[:4],
        notes="   ",
    )
    assert merged.notes == "Original note"
    assert {p.lower() for p in agg.recommended_by} <= {p.lower() for p in merged.recommended_by}
    assert set(agg.tags) <= set(merged.tags)
    assert merged.recommended_at == (rec_at + timedelta(days=2)).replace(tzinfo=UTC)

    # Idempotent when merging identical state
    idempotent = merged.merge_recommendation(
        recommended_by=merged.recommended_by,
        tags=merged.tags,
        notes=merged.notes,
    )
    assert idempotent.recommended_by == merged.recommended_by
    assert idempotent.tags == merged.tags
    assert idempotent.notes == merged.notes


def test_watchlist_edit_and_validation_guards() -> None:
    agg = WatchlistEntryAggregate.create(
        watchlist_id="wl-1",
        owner_id=OwnerId("usr_sam"),
        movie_id="mov-1",
        recommended_at=datetime(2026, 12, 1, 12, 0, tzinfo=UTC),
        recommended_by=["Alice"],
        tags=["sci-fi"],
        notes="Initial",
    )
    edited = agg.edit(recommended_by=["Bob"], notes="  ", notes_provided=True)
    assert edited.recommended_by == ("Bob",)
    assert edited.tags == ("sci-fi",)
    assert edited.notes is None

    with pytest.raises(ValueError, match="WatchlistEntry id"):
        WatchlistEntryAggregate.create(
            watchlist_id=" ",
            owner_id=OwnerId("usr_sam"),
            movie_id="mov-1",
            recommended_at=datetime.now(UTC),
        )
    with pytest.raises(ValueError, match="movie_id"):
        WatchlistEntryAggregate.create(
            watchlist_id="wl-1",
            owner_id=OwnerId("usr_sam"),
            movie_id="",
            recommended_at=datetime.now(UTC),
        )
