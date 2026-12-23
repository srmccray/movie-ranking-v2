"""Pure domain models and TMDB genre mapping for the catalog bounded context."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date

TMDB_GENRE_NAMES: dict[int, str] = {
    28: "Action",
    12: "Adventure",
    16: "Animation",
    35: "Comedy",
    80: "Crime",
    99: "Documentary",
    18: "Drama",
    10751: "Family",
    14: "Fantasy",
    36: "History",
    27: "Horror",
    10402: "Music",
    9648: "Mystery",
    10749: "Romance",
    878: "Science Fiction",
    10770: "TV Movie",
    53: "Thriller",
    10752: "War",
    37: "Western",
}


def resolve_genre_names(genre_ids: Iterable[int]) -> list[str]:
    """Map TMDB genre IDs to human-readable genre names."""
    return [TMDB_GENRE_NAMES.get(gid, f"Genre {gid}") for gid in genre_ids]


@dataclass(frozen=True, slots=True)
class CatalogMovie:
    """Normalized movie metadata returned by MovieMetadataPort."""

    tmdb_id: int
    title: str
    year: int | None = None
    poster_url: str | None = None
    genre_ids: tuple[int, ...] = ()
    release_date: date | None = None
    runtime_minutes: int | None = None
    vote_average: float | None = None
    original_language: str | None = None
    vote_count: int | None = None
    overview: str | None = None
    tagline: str | None = None
    backdrop_url: str | None = None
    imdb_id: str | None = None
    budget: int | None = None
    revenue: int | None = None
    director: str | None = None
    top_cast: tuple[str, ...] = ()

    def genre_names(self) -> tuple[str, ...]:
        """Map TMDB genre IDs to human-readable genre names."""
        return tuple(resolve_genre_names(self.genre_ids))


def merge_catalog_metadata(existing: CatalogMovie, incoming: CatalogMovie) -> CatalogMovie:
    """Merge incoming metadata onto existing without overwriting non-null values with None."""
    if existing.tmdb_id != incoming.tmdb_id:
        raise ValueError(
            f"Cannot merge different movies: {existing.tmdb_id} != {incoming.tmdb_id}"
        )
    return CatalogMovie(
        tmdb_id=incoming.tmdb_id,
        title=incoming.title.strip() or existing.title,
        year=incoming.year if incoming.year is not None else existing.year,
        poster_url=incoming.poster_url if incoming.poster_url is not None else existing.poster_url,
        genre_ids=incoming.genre_ids if incoming.genre_ids else existing.genre_ids,
        release_date=(
            incoming.release_date if incoming.release_date is not None else existing.release_date
        ),
        runtime_minutes=(
            incoming.runtime_minutes
            if incoming.runtime_minutes is not None
            else existing.runtime_minutes
        ),
        vote_average=(
            incoming.vote_average if incoming.vote_average is not None else existing.vote_average
        ),
        original_language=(
            incoming.original_language
            if incoming.original_language is not None
            else existing.original_language
        ),
        vote_count=incoming.vote_count if incoming.vote_count is not None else existing.vote_count,
        overview=incoming.overview if incoming.overview is not None else existing.overview,
        tagline=incoming.tagline if incoming.tagline is not None else existing.tagline,
        backdrop_url=(
            incoming.backdrop_url if incoming.backdrop_url is not None else existing.backdrop_url
        ),
        imdb_id=incoming.imdb_id if incoming.imdb_id is not None else existing.imdb_id,
        budget=incoming.budget if incoming.budget is not None else existing.budget,
        revenue=incoming.revenue if incoming.revenue is not None else existing.revenue,
        director=incoming.director if incoming.director is not None else existing.director,
        top_cast=incoming.top_cast if incoming.top_cast else existing.top_cast,
    )
