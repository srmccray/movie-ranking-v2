"""Pydantic DTOs and serializers for Watchlist recommendations."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field, model_validator

from catalog.domain import resolve_genre_names
from catalog.models import MovieModel
from core.time import normalize_utc
from library.watches.models import LibraryEntryModel
from library.watchlist.models import WatchlistEntryModel


class AddWatchlistRequestDTO(BaseModel):
    """Request body for POST /api/v1/library/watchlist."""

    tmdb_id: int = Field(ge=1)
    recommended_at: datetime | None = None
    recommended_by: list[str] | None = None
    tags: list[str] | None = None
    notes: str | None = None


class EditWatchlistRequestDTO(BaseModel):
    """Request body for PATCH /api/v1/library/watchlist/{watchlist_id}."""

    recommended_at: datetime | None = None
    recommended_by: list[str] | None = None
    tags: list[str] | None = None
    notes: str | None = None


class WatchlistItemDTO(BaseModel):
    """Serialized Watchlist recommendation with derived watched status."""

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
    recommended_at: datetime
    recommended_by: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    notes: str | None = None
    is_watched: bool = False
    library_entry_id: str | None = None
    current_rating: float | None = None
    watch_count: int = 0
    first_watched_at: datetime | None = None
    last_watched_at: datetime | None = None
    is_favorite: bool = False


class WatchlistPageDTO(BaseModel):
    """Paginated Watchlist feed response with filtered unwatched/watched counts."""

    page: int
    page_size: int
    total: int
    unwatched_total: int
    watched_total: int
    items: list[WatchlistItemDTO]


class BulkEditWatchlistRequestDTO(BaseModel):
    """Request body for transactional bulk Watchlist updates or deletion."""

    watchlist_ids: list[str] = Field(min_length=1, max_length=200)
    add_recommended_by: list[str] = Field(default_factory=list, max_length=20)
    add_tags: list[str] = Field(default_factory=list, max_length=20)
    delete: bool = False

    @model_validator(mode="after")
    def _validate_operation(self) -> BulkEditWatchlistRequestDTO:
        if not self.delete and not self.add_recommended_by and not self.add_tags:
            raise ValueError("Provide add_recommended_by, add_tags, or delete=true.")
        return self


class BulkEditWatchlistResponseDTO(BaseModel):
    """Summary counts returned from transactional bulk Watchlist updates."""

    updated_count: int
    deleted_count: int


def serialize_watchlist_item(
    entry: WatchlistEntryModel,
    movie: MovieModel,
    library_entry: LibraryEntryModel | None = None,
) -> WatchlistItemDTO:
    """Serialize a WatchlistEntryModel + MovieModel + optional LibraryEntryModel."""
    return WatchlistItemDTO(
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
        recommended_at=normalize_utc(entry.recommended_at),
        recommended_by=list(entry.recommended_by or []),
        tags=list(entry.tags or []),
        notes=entry.notes,
        is_watched=library_entry is not None,
        library_entry_id=library_entry.id if library_entry else None,
        current_rating=library_entry.current_rating if library_entry else None,
        watch_count=library_entry.watch_count if library_entry else 0,
        first_watched_at=(normalize_utc(library_entry.first_watched_at) if library_entry else None),
        last_watched_at=(normalize_utc(library_entry.last_watched_at) if library_entry else None),
        is_favorite=bool(library_entry.is_favorite) if library_entry else False,
    )
