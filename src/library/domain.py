"""Pure domain aggregate for LibraryEntry and WatchEvent (ADR-0025)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

from core.owner import OwnerId

WatchSource = Literal["manual", "prime_import", "v1_migration"]


def normalize_utc(value: datetime) -> datetime:
    """Normalize any datetime into timezone-aware UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


@dataclass(frozen=True, slots=True)
class Rating:
    """Validated 1..5 integer rating value object."""

    value: int

    def __post_init__(self) -> None:
        if (
            isinstance(self.value, bool)
            or not isinstance(self.value, int)
            or not 1 <= self.value <= 5
        ):
            raise ValueError("Rating must be an integer between 1 and 5.")


@dataclass(frozen=True, slots=True)
class WatchRecord:
    """Immutable single viewing event with watched_at UTC timestamp and 1..5 rating."""

    id: str
    watched_at: datetime
    rating: int
    source: WatchSource = "manual"
    external_key: str | None = None

    def __post_init__(self) -> None:
        if not self.id.strip():
            raise ValueError("WatchRecord id must not be empty.")
        Rating(self.rating)
        object.__setattr__(self, "watched_at", normalize_utc(self.watched_at))


@dataclass(frozen=True, slots=True)
class LibraryEntryAggregate:
    """Aggregate root owning 1..N WatchRecord events for an (owner_id, movie_id) pair."""

    id: str
    owner_id: OwnerId
    movie_id: str
    watches: tuple[WatchRecord, ...]

    def __post_init__(self) -> None:
        if not self.id.strip():
            raise ValueError("LibraryEntry id must not be empty.")
        if not self.movie_id.strip():
            raise ValueError("movie_id must not be empty.")
        if not self.watches:
            raise ValueError("LibraryEntryAggregate must contain at least one WatchRecord.")
        ordered = tuple(sorted(self.watches, key=lambda w: (w.watched_at, w.id), reverse=True))
        object.__setattr__(self, "watches", ordered)

    @property
    def watch_count(self) -> int:
        """Total number of recorded watches (including rewatches)."""
        return len(self.watches)

    @property
    def current_rating(self) -> int:
        """Rating of the chronologically latest watch."""
        return self.watches[0].rating

    @property
    def last_watched_at(self) -> datetime:
        """UTC timestamp of the most recent watch."""
        return self.watches[0].watched_at

    @property
    def first_watched_at(self) -> datetime:
        """UTC timestamp of the earliest watch."""
        return self.watches[-1].watched_at

    @classmethod
    def create_initial(
        cls,
        *,
        entry_id: str,
        owner_id: OwnerId,
        movie_id: str,
        watch: WatchRecord,
    ) -> LibraryEntryAggregate:
        """Create a new LibraryEntryAggregate with its first WatchRecord."""
        return cls(id=entry_id, owner_id=owner_id, movie_id=movie_id, watches=(watch,))

    def record_watch(self, watch: WatchRecord) -> LibraryEntryAggregate:
        """Append a rewatch without overwriting prior watch dates or ratings."""
        if any(w.id == watch.id for w in self.watches):
            raise ValueError(f"Duplicate watch id '{watch.id}'.")
        return LibraryEntryAggregate(
            id=self.id,
            owner_id=self.owner_id,
            movie_id=self.movie_id,
            watches=(*self.watches, watch),
        )

    def edit_watch(
        self,
        watch_id: str,
        *,
        watched_at: datetime | None = None,
        rating: int | None = None,
    ) -> LibraryEntryAggregate:
        """Edit an existing watch's date or rating without changing watch_count."""
        found = False
        updated: list[WatchRecord] = []
        for w in self.watches:
            if w.id == watch_id:
                found = True
                updated.append(
                    WatchRecord(
                        id=w.id,
                        watched_at=watched_at if watched_at is not None else w.watched_at,
                        rating=rating if rating is not None else w.rating,
                        source=w.source,
                        external_key=w.external_key,
                    )
                )
            else:
                updated.append(w)
        if not found:
            raise KeyError(f"Watch '{watch_id}' not found in entry '{self.id}'.")
        return LibraryEntryAggregate(
            id=self.id,
            owner_id=self.owner_id,
            movie_id=self.movie_id,
            watches=tuple(updated),
        )

    def remove_watch(self, watch_id: str) -> LibraryEntryAggregate | None:
        """Remove a watch; returns None if the final watch was removed."""
        remaining = tuple(w for w in self.watches if w.id != watch_id)
        if len(remaining) == len(self.watches):
            raise KeyError(f"Watch '{watch_id}' not found in entry '{self.id}'.")
        if not remaining:
            return None
        return LibraryEntryAggregate(
            id=self.id,
            owner_id=self.owner_id,
            movie_id=self.movie_id,
            watches=remaining,
        )
