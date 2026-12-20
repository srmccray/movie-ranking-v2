"""Pure domain models and TMDB genre mapping for the catalog bounded context."""

from __future__ import annotations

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

    def genre_names(self) -> tuple[str, ...]:
        """Map TMDB genre IDs to human-readable genre names."""
        return tuple(TMDB_GENRE_NAMES.get(gid, f"Genre {gid}") for gid in self.genre_ids)
