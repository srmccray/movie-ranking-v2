"""Pure domain aggregate for WatchlistEntry (PRD-0013, ADR-0007)."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

from core.owner import OwnerId
from core.time import normalize_utc
from library.watches.domain import (
    merge_entry_tags,
    merge_watched_with,
    normalize_entry_tags,
    normalize_watch_notes,
    normalize_watched_with,
)


class AlreadyWatchedMovieError(ValueError):
    """Raised when attempting to add an already-watched library movie to Watchlist."""


@dataclass(frozen=True, slots=True)
class WatchlistEntryAggregate:
    """Owner-scoped Watchlist recommendation aggregate for an unwatched movie."""

    id: str
    owner_id: OwnerId
    movie_id: str
    recommended_at: datetime
    recommended_by: tuple[str, ...] = ()
    tags: tuple[str, ...] = ()
    notes: str | None = None

    def __post_init__(self) -> None:
        if not self.id.strip():
            raise ValueError("WatchlistEntry id must not be empty.")
        if not self.movie_id.strip():
            raise ValueError("movie_id must not be empty.")
        object.__setattr__(self, "recommended_at", normalize_utc(self.recommended_at))
        object.__setattr__(self, "recommended_by", normalize_watched_with(self.recommended_by))
        object.__setattr__(self, "tags", normalize_entry_tags(self.tags))
        object.__setattr__(self, "notes", normalize_watch_notes(self.notes))

    @classmethod
    def create(
        cls,
        *,
        watchlist_id: str,
        owner_id: OwnerId,
        movie_id: str,
        recommended_at: datetime,
        recommended_by: Sequence[str] = (),
        tags: Sequence[str] = (),
        notes: str | None = None,
    ) -> WatchlistEntryAggregate:
        """Create a new WatchlistEntryAggregate with normalized fields."""
        return cls(
            id=watchlist_id,
            owner_id=owner_id,
            movie_id=movie_id,
            recommended_at=recommended_at,
            recommended_by=tuple(recommended_by),
            tags=tuple(tags),
            notes=notes,
        )

    def merge_recommendation(
        self,
        *,
        recommended_at: datetime | None = None,
        recommended_by: Sequence[str] | None = None,
        tags: Sequence[str] | None = None,
        notes: str | None = None,
    ) -> WatchlistEntryAggregate:
        """Merge a duplicate recommendation (+1 Recommender, union tags, optional notes)."""
        merged_notes = normalize_watch_notes(notes)
        return WatchlistEntryAggregate(
            id=self.id,
            owner_id=self.owner_id,
            movie_id=self.movie_id,
            recommended_at=(
                normalize_utc(recommended_at) if recommended_at is not None else self.recommended_at
            ),
            recommended_by=merge_watched_with(self.recommended_by, recommended_by),
            tags=merge_entry_tags(self.tags, tags),
            notes=merged_notes if merged_notes is not None else self.notes,
        )

    def edit(
        self,
        *,
        recommended_at: datetime | None = None,
        recommended_by: Sequence[str] | None = None,
        tags: Sequence[str] | None = None,
        notes: str | None = None,
        notes_provided: bool = False,
    ) -> WatchlistEntryAggregate:
        """Update provided Watchlist fields while preserving invariants."""
        return WatchlistEntryAggregate(
            id=self.id,
            owner_id=self.owner_id,
            movie_id=self.movie_id,
            recommended_at=(
                normalize_utc(recommended_at) if recommended_at is not None else self.recommended_at
            ),
            recommended_by=(
                normalize_watched_with(recommended_by)
                if recommended_by is not None
                else self.recommended_by
            ),
            tags=normalize_entry_tags(tags) if tags is not None else self.tags,
            notes=normalize_watch_notes(notes) if notes_provided else self.notes,
        )
