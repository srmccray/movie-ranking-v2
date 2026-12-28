"""Pure domain aggregate for LibraryEntry and WatchEvent (ADR-0025, ADR-0026)."""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

from core.owner import OwnerId
from core.time import normalize_utc
from library.enrichment_domain import (
    MAX_COMPANION_LEN,
    MAX_ENTRY_TAGS,
    MAX_TAG_LEN,
    MAX_WATCH_NOTES_LEN,
    MAX_WATCH_PLATFORM_LEN,
    MAX_WATCHED_WITH,
    VALID_STANDOUT_ASPECT_SET,
    VALID_STANDOUT_ASPECTS,
    VALID_WATCH_FORMATS,
    MissingDetailFilter,
    StandoutAspect,
    VocabularyKind,
    WatchFormat,
    WatchSource,
    aggregate_platforms,
    aggregate_vocabulary,
    delete_entry_tag,
    delete_person_token,
    merge_entry_tags,
    merge_standout_aspects,
    merge_watched_with,
    normalize_entry_tags,
    normalize_standout_aspects,
    normalize_watch_format,
    normalize_watch_notes,
    normalize_watch_platform,
    normalize_watched_with,
    rename_entry_tag,
    rename_person_token,
)

__all__ = [
    "MAX_COMPANION_LEN",
    "MAX_ENTRY_TAGS",
    "MAX_TAG_LEN",
    "MAX_WATCHED_WITH",
    "MAX_WATCH_NOTES_LEN",
    "MAX_WATCH_PLATFORM_LEN",
    "VALID_HALF_STAR_RATINGS",
    "VALID_STANDOUT_ASPECTS",
    "VALID_STANDOUT_ASPECT_SET",
    "VALID_WATCH_FORMATS",
    "LibraryEntryAggregate",
    "MissingDetailFilter",
    "Rating",
    "StandoutAspect",
    "VocabularyKind",
    "WatchFormat",
    "WatchRecord",
    "WatchSource",
    "aggregate_platforms",
    "aggregate_vocabulary",
    "delete_entry_tag",
    "delete_person_token",
    "merge_entry_tags",
    "merge_standout_aspects",
    "merge_watched_with",
    "normalize_entry_tags",
    "normalize_rating",
    "normalize_standout_aspects",
    "normalize_watch_format",
    "normalize_watch_notes",
    "normalize_watch_platform",
    "normalize_watched_with",
    "rename_entry_tag",
    "rename_person_token",
]

VALID_HALF_STAR_RATINGS: tuple[float, ...] = tuple(step / 2.0 for step in range(1, 11))


def normalize_rating(raw: int | float) -> float:
    """Validate and normalize a rating in 0.5 increments between 0.5 and 5.0."""
    if isinstance(raw, bool) or not isinstance(raw, (int, float)):
        raise ValueError("Rating must be a number in 0.5 increments between 0.5 and 5.0.")
    val = float(raw)
    if not math.isfinite(val):
        raise ValueError("Rating must be a finite number between 0.5 and 5.0.")
    doubled = val * 2.0
    rounded = round(doubled)
    if not math.isclose(doubled, rounded, rel_tol=0.0, abs_tol=1e-9) or not 1 <= rounded <= 10:
        raise ValueError("Rating must be in 0.5 increments between 0.5 and 5.0.")
    return rounded / 2.0


@dataclass(frozen=True, slots=True)
class Rating:
    """Validated 0.5..5.0 half-star rating value object."""

    value: float

    def __post_init__(self) -> None:
        object.__setattr__(self, "value", normalize_rating(self.value))


@dataclass(frozen=True, slots=True)
class WatchRecord:
    """Immutable single viewing event with watched_at UTC timestamp and 0.5..5.0 rating."""

    id: str
    watched_at: datetime
    rating: float
    source: WatchSource = "manual"
    external_key: str | None = None
    notes: str | None = None
    would_not_rewatch: bool = False
    watch_format: WatchFormat | None = None
    watch_platform: str | None = None
    standout_aspects: tuple[StandoutAspect, ...] = ()
    has_exact_date: bool = True
    watched_with: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        if not self.id.strip():
            raise ValueError("WatchRecord id must not be empty.")
        object.__setattr__(self, "rating", Rating(self.rating).value)
        object.__setattr__(self, "watched_at", normalize_utc(self.watched_at))
        object.__setattr__(self, "notes", normalize_watch_notes(self.notes))
        object.__setattr__(self, "watch_format", normalize_watch_format(self.watch_format))
        object.__setattr__(self, "watch_platform", normalize_watch_platform(self.watch_platform))
        object.__setattr__(
            self, "standout_aspects", normalize_standout_aspects(self.standout_aspects)
        )
        object.__setattr__(self, "has_exact_date", bool(self.has_exact_date))
        object.__setattr__(self, "watched_with", normalize_watched_with(self.watched_with))


@dataclass(frozen=True, slots=True)
class LibraryEntryAggregate:
    """Aggregate root owning 1..N WatchRecord events for an (owner_id, movie_id) pair."""

    id: str
    owner_id: OwnerId
    movie_id: str
    watches: tuple[WatchRecord, ...]
    is_favorite: bool = False
    tags: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        if not self.id.strip():
            raise ValueError("LibraryEntry id must not be empty.")
        if not self.movie_id.strip():
            raise ValueError("movie_id must not be empty.")
        if not self.watches:
            raise ValueError("LibraryEntryAggregate must contain at least one WatchRecord.")
        ordered = tuple(sorted(self.watches, key=lambda w: (w.watched_at, w.id), reverse=True))
        object.__setattr__(self, "watches", ordered)
        object.__setattr__(self, "tags", normalize_entry_tags(self.tags))

    @property
    def watch_count(self) -> int:
        """Total number of recorded watches (including rewatches)."""
        return len(self.watches)

    @property
    def current_rating(self) -> float:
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
        is_favorite: bool = False,
        tags: Sequence[str] = (),
    ) -> LibraryEntryAggregate:
        """Create a new LibraryEntryAggregate with its first WatchRecord."""
        return cls(
            id=entry_id,
            owner_id=owner_id,
            movie_id=movie_id,
            watches=(watch,),
            is_favorite=is_favorite,
            tags=tuple(tags),
        )

    def record_watch(self, watch: WatchRecord) -> LibraryEntryAggregate:
        """Append a rewatch without overwriting prior watch dates or ratings."""
        if any(w.id == watch.id for w in self.watches):
            raise ValueError(f"Duplicate watch id '{watch.id}'.")
        return LibraryEntryAggregate(
            id=self.id,
            owner_id=self.owner_id,
            movie_id=self.movie_id,
            watches=(*self.watches, watch),
            is_favorite=self.is_favorite,
            tags=self.tags,
        )

    def edit_watch(
        self,
        watch_id: str,
        *,
        watched_at: datetime | None = None,
        rating: float | None = None,
        notes: str | None = None,
        notes_provided: bool = False,
        would_not_rewatch: bool | None = None,
        watch_format: str | None = None,
        watch_format_provided: bool = False,
        watch_platform: str | None = None,
        watch_platform_provided: bool = False,
        standout_aspects: Sequence[str] | None = None,
        has_exact_date: bool | None = None,
        watched_with: Sequence[str] | None = None,
        is_favorite: bool | None = None,
        tags: Sequence[str] | None = None,
    ) -> LibraryEntryAggregate:
        """Edit an existing watch's fields and entry-level metadata without changing watch_count."""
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
                        notes=normalize_watch_notes(notes) if notes_provided else w.notes,
                        would_not_rewatch=(
                            would_not_rewatch
                            if would_not_rewatch is not None
                            else w.would_not_rewatch
                        ),
                        watch_format=(
                            normalize_watch_format(watch_format)
                            if watch_format_provided
                            else w.watch_format
                        ),
                        watch_platform=(
                            normalize_watch_platform(watch_platform)
                            if watch_platform_provided
                            else w.watch_platform
                        ),
                        standout_aspects=(
                            normalize_standout_aspects(standout_aspects)
                            if standout_aspects is not None
                            else w.standout_aspects
                        ),
                        has_exact_date=(
                            has_exact_date if has_exact_date is not None else w.has_exact_date
                        ),
                        watched_with=normalize_watched_with(watched_with)
                        if watched_with is not None
                        else w.watched_with,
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
            is_favorite=is_favorite if is_favorite is not None else self.is_favorite,
            tags=normalize_entry_tags(tags) if tags is not None else self.tags,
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
            is_favorite=self.is_favorite,
            tags=self.tags,
        )
