"""Pydantic DTOs and serializers for library entries, watch tiles, and movie details."""

from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime
from typing import Annotated, cast

from pydantic import AfterValidator, BaseModel, BeforeValidator, Field

from catalog.domain import resolve_genre_names
from catalog.models import MovieModel
from core.time import normalize_utc
from library.domain import (
    StandoutAspect,
    WatchFormat,
    WatchSource,
    normalize_rating,
    normalize_standout_aspects,
    normalize_watch_format,
    normalize_watch_platform,
)
from library.models import LibraryEntryModel, WatchEventModel
from library.watchlist_models import WatchlistEntryModel


def _validate_watch_format(value: object) -> WatchFormat | None:
    if value is None or isinstance(value, str):
        return normalize_watch_format(value)
    raise ValueError("watch_format must be a string or null.")


def _validate_watch_platform(value: object) -> str | None:
    if value is None or isinstance(value, str):
        return normalize_watch_platform(value)
    raise ValueError("watch_platform must be a string or null.")


def _validate_standout_aspects(value: object) -> list[StandoutAspect] | None:
    if value is None:
        return None
    if isinstance(value, list) and all(isinstance(v, str) for v in value):
        return list(normalize_standout_aspects(value))
    raise ValueError("standout_aspects must be a list of valid standout aspect slugs or null.")


NormalizedWatchFormat = Annotated[WatchFormat | None, BeforeValidator(_validate_watch_format)]
NormalizedWatchPlatform = Annotated[str | None, BeforeValidator(_validate_watch_platform)]
ValidatedStandoutAspects = Annotated[
    list[StandoutAspect] | None, BeforeValidator(_validate_standout_aspects)
]
HalfStarRating = Annotated[float, AfterValidator(normalize_rating)]


class LogWatchRequestDTO(BaseModel):
    """Request body for POST /api/v1/library/watches."""

    tmdb_id: int = Field(ge=1)
    rating: HalfStarRating = Field(ge=0.5, le=5.0)
    watched_at: datetime | None = None
    notes: str | None = None
    would_not_rewatch: bool = False
    watch_format: NormalizedWatchFormat = Field(
        default=None, description="Optional watch format: theater, home, or airplane."
    )
    watch_platform: NormalizedWatchPlatform = Field(
        default=None, description="Optional streaming service or theatrical format (max 48 chars)."
    )
    standout_aspects: ValidatedStandoutAspects = None
    has_exact_date: bool = True
    watched_with: list[str] | None = None
    is_favorite: bool | None = None
    tags: list[str] | None = None
    recommended_by: list[str] | None = None


class EditWatchRequestDTO(BaseModel):
    """Request body for PATCH /api/v1/library/watches/{watch_id}."""

    rating: HalfStarRating | None = Field(default=None, ge=0.5, le=5.0)
    watched_at: datetime | None = None
    notes: str | None = None
    would_not_rewatch: bool | None = None
    watch_format: NormalizedWatchFormat = Field(
        default=None, description="Optional watch format: theater, home, or airplane."
    )
    watch_platform: NormalizedWatchPlatform = Field(
        default=None, description="Optional streaming service or theatrical format (max 48 chars)."
    )
    standout_aspects: ValidatedStandoutAspects = None
    has_exact_date: bool | None = None
    watched_with: list[str] | None = None
    is_favorite: bool | None = None
    tags: list[str] | None = None
    recommended_by: list[str] | None = None


class WatchEventDTO(BaseModel):
    """Serialized watch/rewatch event."""

    id: str
    watched_at: datetime
    rating: float
    source: WatchSource
    notes: str | None = None
    would_not_rewatch: bool = False
    watch_format: WatchFormat | None = Field(
        default=None, description="Optional watch format: theater, home, or airplane."
    )
    watch_platform: str | None = None
    standout_aspects: list[StandoutAspect] = Field(default_factory=list)
    has_exact_date: bool = True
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
    current_rating: float
    watch_count: int
    first_watched_at: datetime
    last_watched_at: datetime
    is_favorite: bool = False
    tags: list[str] = Field(default_factory=list)
    recommended_by: list[str] = Field(default_factory=list)
    watches: list[WatchEventDTO]


class VocabularyItemDTO(BaseModel):
    """Single owner-scoped tag or companion vocabulary entry with usage count."""

    value: str
    count: int


class LibraryVocabularyDTO(BaseModel):
    """Owner-scoped reusable tags, companions, and watchlist vocabularies ordered by frequency."""

    tags: list[VocabularyItemDTO]
    watched_with: list[VocabularyItemDTO]
    watchlist_tags: list[VocabularyItemDTO] = Field(default_factory=list)
    recommended_by: list[VocabularyItemDTO] = Field(default_factory=list)
    watch_platforms: list[VocabularyItemDTO] = Field(default_factory=list)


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
    rating: float
    watched_at: datetime
    source: WatchSource
    watch_number: int
    total_watches: int
    notes: str | None = None
    would_not_rewatch: bool = False
    watch_format: WatchFormat | None = Field(
        default=None, description="Optional watch format: theater, home, or airplane."
    )
    watch_platform: str | None = None
    standout_aspects: list[StandoutAspect] = Field(default_factory=list)
    has_exact_date: bool = True
    watched_with: list[str] = Field(default_factory=list)
    is_favorite: bool = False
    tags: list[str] = Field(default_factory=list)
    recommended_by: list[str] = Field(default_factory=list)


class WatchFeedPageDTO(BaseModel):
    """Paginated per-watch feed response."""

    page: int
    page_size: int
    total: int
    items: list[WatchTileDTO]


class MovieDetailResponseDTO(BaseModel):
    """Rich movie detail drawer payload served strictly from Postgres."""

    movie_id: str
    entry_id: str | None = None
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
    current_rating: float | None = None
    watch_count: int = 0
    first_watched_at: datetime | None = None
    last_watched_at: datetime | None = None
    is_favorite: bool = False
    tags: list[str] = Field(default_factory=list)
    watches: list[WatchEventDTO]
    watchlist_id: str | None = None
    recommended_at: datetime | None = None
    recommended_by: list[str] = Field(default_factory=list)
    recommendation_notes: str | None = None


def _serialize_watches(watches: Sequence[WatchEventModel]) -> list[WatchEventDTO]:
    ordered_watches = sorted(
        watches, key=lambda w: (normalize_utc(w.watched_at), w.id), reverse=True
    )
    return [
        WatchEventDTO(
            id=w.id,
            watched_at=normalize_utc(w.watched_at),
            rating=w.rating,
            source=cast(WatchSource, w.source),
            notes=w.notes,
            would_not_rewatch=bool(w.would_not_rewatch),
            watch_format=cast(WatchFormat | None, w.watch_format),
            watch_platform=w.watch_platform,
            standout_aspects=cast(list[StandoutAspect], list(w.standout_aspects or [])),
            has_exact_date=bool(w.has_exact_date),
            watched_with=list(w.watched_with or []),
        )
        for w in ordered_watches
    ]


def serialize_watch_tile(
    watch: WatchEventModel,
    entry: LibraryEntryModel,
    movie: MovieModel,
    watch_number: int,
    *,
    recommended_by: Sequence[str] = (),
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
        genre_names=resolve_genre_names(movie.genre_ids),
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
        watch_platform=watch.watch_platform,
        standout_aspects=cast(list[StandoutAspect], list(watch.standout_aspects or [])),
        has_exact_date=bool(watch.has_exact_date),
        watched_with=list(watch.watched_with or []),
        is_favorite=bool(entry.is_favorite),
        tags=list(entry.tags or []),
        recommended_by=list(recommended_by),
    )


def serialize_entry(
    entry: LibraryEntryModel,
    movie: MovieModel,
    *,
    recommended_by: Sequence[str] = (),
) -> LibraryEntryDTO:
    """Serialize a LibraryEntryModel + MovieModel into LibraryEntryDTO."""
    return LibraryEntryDTO(
        id=entry.id,
        movie_id=movie.id,
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        poster_url=movie.poster_url,
        genre_names=resolve_genre_names(movie.genre_ids),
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
        recommended_by=list(recommended_by),
        watches=_serialize_watches(entry.watches),
    )


def serialize_movie_detail(
    entry: LibraryEntryModel | None,
    movie: MovieModel,
    watchlist_entry: WatchlistEntryModel | None = None,
) -> MovieDetailResponseDTO:
    """Serialize rich cached MovieModel metadata + watches + optional Watchlist provenance."""
    imdb_url = f"https://www.imdb.com/title/{movie.imdb_id}/" if movie.imdb_id else None
    tags = (
        list(entry.tags or [])
        if entry is not None
        else list(watchlist_entry.tags or [])
        if watchlist_entry is not None
        else []
    )
    return MovieDetailResponseDTO(
        movie_id=movie.id,
        entry_id=entry.id if entry is not None else None,
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        release_date=movie.release_date.isoformat() if movie.release_date else None,
        poster_url=movie.poster_url,
        backdrop_url=movie.backdrop_url,
        tagline=movie.tagline,
        overview=movie.overview,
        genre_names=resolve_genre_names(movie.genre_ids),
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
        current_rating=entry.current_rating if entry is not None else None,
        watch_count=entry.watch_count if entry is not None else 0,
        first_watched_at=normalize_utc(entry.first_watched_at) if entry is not None else None,
        last_watched_at=normalize_utc(entry.last_watched_at) if entry is not None else None,
        is_favorite=bool(entry.is_favorite) if entry is not None else False,
        tags=tags,
        watches=_serialize_watches(entry.watches) if entry is not None else [],
        watchlist_id=watchlist_entry.id if watchlist_entry is not None else None,
        recommended_at=(
            normalize_utc(watchlist_entry.recommended_at) if watchlist_entry is not None else None
        ),
        recommended_by=(
            list(watchlist_entry.recommended_by or []) if watchlist_entry is not None else []
        ),
        recommendation_notes=(watchlist_entry.notes if watchlist_entry is not None else None),
    )
