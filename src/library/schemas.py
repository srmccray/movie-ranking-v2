"""Pydantic DTOs and serializers for library entries, watch tiles, and movie details."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated, cast

from pydantic import BaseModel, BeforeValidator, Field

from catalog.domain import TMDB_GENRE_NAMES
from catalog.models import MovieModel
from core.time import normalize_utc
from library.domain import WatchFormat, WatchSource, normalize_watch_format
from library.models import LibraryEntryModel, WatchEventModel


def _validate_watch_format(value: object) -> WatchFormat | None:
    if value is None or isinstance(value, str):
        return normalize_watch_format(value)
    raise ValueError("watch_format must be a string or null.")


NormalizedWatchFormat = Annotated[WatchFormat | None, BeforeValidator(_validate_watch_format)]


class LogWatchRequestDTO(BaseModel):
    """Request body for POST /api/v1/library/watches."""

    tmdb_id: int = Field(ge=1)
    rating: int = Field(ge=1, le=5)
    watched_at: datetime | None = None
    notes: str | None = None
    would_not_rewatch: bool = False
    watch_format: NormalizedWatchFormat = Field(
        default=None, description="Optional watch format: theater, home, or airplane."
    )
    watched_with: list[str] | None = None
    is_favorite: bool | None = None
    tags: list[str] | None = None


class EditWatchRequestDTO(BaseModel):
    """Request body for PATCH /api/v1/library/watches/{watch_id}."""

    rating: int | None = Field(default=None, ge=1, le=5)
    watched_at: datetime | None = None
    notes: str | None = None
    would_not_rewatch: bool | None = None
    watch_format: NormalizedWatchFormat = Field(
        default=None, description="Optional watch format: theater, home, or airplane."
    )
    watched_with: list[str] | None = None
    is_favorite: bool | None = None
    tags: list[str] | None = None


class WatchEventDTO(BaseModel):
    """Serialized watch/rewatch event."""

    id: str
    watched_at: datetime
    rating: int
    source: WatchSource
    notes: str | None = None
    would_not_rewatch: bool = False
    watch_format: WatchFormat | None = Field(
        default=None, description="Optional watch format: theater, home, or airplane."
    )
    watched_with: list[str] = Field(default_factory=list)


class LibraryEntryDTO(BaseModel):
    """Serialized movie library entry with newest-first watch history."""

    id: str
    movie_id: str
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    genre_names: list[str]
    runtime_minutes: int | None = None
    director: str | None = None
    top_cast: list[str] = Field(default_factory=list)
    overview: str | None = None
    vote_average: float | None = None
    vote_count: int | None = None
    imdb_id: str | None = None
    budget: int | None = None
    revenue: int | None = None
    current_rating: int
    watch_count: int
    first_watched_at: datetime
    last_watched_at: datetime
    is_favorite: bool = False
    tags: list[str] = Field(default_factory=list)
    watches: list[WatchEventDTO]


class LibraryPageDTO(BaseModel):
    """Paginated library response."""

    page: int
    page_size: int
    total: int
    items: list[LibraryEntryDTO]


class VocabularyItemDTO(BaseModel):
    """Single owner-scoped tag or companion vocabulary entry with usage count."""

    value: str
    count: int


class LibraryVocabularyDTO(BaseModel):
    """Owner-scoped reusable tags and watched_with companions ordered by frequency."""

    tags: list[VocabularyItemDTO]
    watched_with: list[VocabularyItemDTO]


class WatchTileDTO(BaseModel):
    """Serialized per-watch feed tile for home feed rendering and inline editing."""

    watch_id: str
    entry_id: str
    movie_id: str
    tmdb_id: int
    title: str
    year: int | None
    poster_url: str | None
    genre_names: list[str]
    runtime_minutes: int | None = None
    director: str | None = None
    rating: int
    watched_at: datetime
    source: WatchSource
    watch_number: int
    total_watches: int
    notes: str | None = None
    would_not_rewatch: bool = False
    watch_format: WatchFormat | None = Field(
        default=None, description="Optional watch format: theater, home, or airplane."
    )
    watched_with: list[str] = Field(default_factory=list)
    is_favorite: bool = False
    tags: list[str] = Field(default_factory=list)


class WatchFeedPageDTO(BaseModel):
    """Paginated per-watch feed response."""

    page: int
    page_size: int
    total: int
    items: list[WatchTileDTO]


class MovieDetailResponseDTO(BaseModel):
    """Rich movie detail drawer payload served strictly from Postgres."""

    movie_id: str
    entry_id: str
    tmdb_id: int
    title: str
    year: int | None
    release_date: str | None = None
    poster_url: str | None
    backdrop_url: str | None = None
    tagline: str | None = None
    overview: str | None = None
    genre_names: list[str]
    runtime_minutes: int | None = None
    director: str | None = None
    top_cast: list[str] = Field(default_factory=list)
    vote_average: float | None = None
    vote_count: int | None = None
    budget: int | None = None
    revenue: int | None = None
    imdb_id: str | None = None
    imdb_url: str | None = None
    original_language: str | None = None
    current_rating: int
    watch_count: int
    first_watched_at: datetime
    last_watched_at: datetime
    is_favorite: bool = False
    tags: list[str] = Field(default_factory=list)
    watches: list[WatchEventDTO]


def serialize_watch_tile(
    watch: WatchEventModel,
    entry: LibraryEntryModel,
    movie: MovieModel,
    watch_number: int,
) -> WatchTileDTO:
    """Serialize a WatchEventModel + parent entry + movie into WatchTileDTO."""
    return WatchTileDTO(
        watch_id=watch.id,
        entry_id=entry.id,
        movie_id=movie.id,
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        poster_url=movie.poster_url,
        genre_names=[TMDB_GENRE_NAMES.get(g, f"Genre {g}") for g in movie.genre_ids],
        runtime_minutes=movie.runtime_minutes,
        director=movie.director,
        rating=watch.rating,
        watched_at=normalize_utc(watch.watched_at),
        source=cast(WatchSource, watch.source),
        watch_number=watch_number,
        total_watches=entry.watch_count,
        notes=watch.notes,
        would_not_rewatch=bool(watch.would_not_rewatch),
        watch_format=cast(WatchFormat | None, watch.watch_format),
        watched_with=list(watch.watched_with or []),
        is_favorite=bool(entry.is_favorite),
        tags=list(entry.tags or []),
    )


def serialize_entry(entry: LibraryEntryModel, movie: MovieModel) -> LibraryEntryDTO:
    """Serialize a LibraryEntryModel + MovieModel into LibraryEntryDTO."""
    ordered_watches = sorted(
        entry.watches, key=lambda w: (normalize_utc(w.watched_at), w.id), reverse=True
    )
    return LibraryEntryDTO(
        id=entry.id,
        movie_id=movie.id,
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        poster_url=movie.poster_url,
        genre_names=[TMDB_GENRE_NAMES.get(g, f"Genre {g}") for g in movie.genre_ids],
        runtime_minutes=movie.runtime_minutes,
        director=movie.director,
        top_cast=list(movie.top_cast or []),
        overview=movie.overview,
        vote_average=movie.vote_average,
        vote_count=movie.vote_count,
        imdb_id=movie.imdb_id,
        budget=movie.budget,
        revenue=movie.revenue,
        current_rating=entry.current_rating,
        watch_count=entry.watch_count,
        first_watched_at=normalize_utc(entry.first_watched_at),
        last_watched_at=normalize_utc(entry.last_watched_at),
        is_favorite=bool(entry.is_favorite),
        tags=list(entry.tags or []),
        watches=[
            WatchEventDTO(
                id=w.id,
                watched_at=normalize_utc(w.watched_at),
                rating=w.rating,
                source=cast(WatchSource, w.source),
                notes=w.notes,
                would_not_rewatch=bool(w.would_not_rewatch),
                watch_format=cast(WatchFormat | None, w.watch_format),
                watched_with=list(w.watched_with or []),
            )
            for w in ordered_watches
        ],
    )


def serialize_movie_detail(entry: LibraryEntryModel, movie: MovieModel) -> MovieDetailResponseDTO:
    """Serialize rich cached MovieModel metadata + owner watches for the detail drawer."""
    ordered_watches = sorted(
        entry.watches, key=lambda w: (normalize_utc(w.watched_at), w.id), reverse=True
    )
    imdb_url = f"https://www.imdb.com/title/{movie.imdb_id}/" if movie.imdb_id else None
    return MovieDetailResponseDTO(
        movie_id=movie.id,
        entry_id=entry.id,
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        release_date=movie.release_date.isoformat() if movie.release_date else None,
        poster_url=movie.poster_url,
        backdrop_url=movie.backdrop_url,
        tagline=movie.tagline,
        overview=movie.overview,
        genre_names=[TMDB_GENRE_NAMES.get(g, f"Genre {g}") for g in movie.genre_ids],
        runtime_minutes=movie.runtime_minutes,
        director=movie.director,
        top_cast=list(movie.top_cast or []),
        vote_average=movie.vote_average,
        vote_count=movie.vote_count,
        budget=movie.budget,
        revenue=movie.revenue,
        imdb_id=movie.imdb_id,
        imdb_url=imdb_url,
        original_language=movie.original_language,
        current_rating=entry.current_rating,
        watch_count=entry.watch_count,
        first_watched_at=normalize_utc(entry.first_watched_at),
        last_watched_at=normalize_utc(entry.last_watched_at),
        is_favorite=bool(entry.is_favorite),
        tags=list(entry.tags or []),
        watches=[
            WatchEventDTO(
                id=w.id,
                watched_at=normalize_utc(w.watched_at),
                rating=w.rating,
                source=cast(WatchSource, w.source),
                notes=w.notes,
                would_not_rewatch=bool(w.would_not_rewatch),
                watch_format=cast(WatchFormat | None, w.watch_format),
                watched_with=list(w.watched_with or []),
            )
            for w in ordered_watches
        ],
    )
