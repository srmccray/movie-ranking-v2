"""Pure domain value objects for Year-in-Review (Wrapped) analytics."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, date, datetime
from typing import TYPE_CHECKING, Literal

if TYPE_CHECKING:
    from analytics.wrapped_chapters import (
        CrewChapter,
        DudsChapter,
        HitsChapter,
        HotTakesChapter,
        RhythmChapter,
        WorldPassport,
    )

WrappedScope = Literal["year", "all"]


@dataclass(frozen=True, slots=True)
class WrappedWatchSample:
    """Pure projection of a watch event joined with movie & library entry metadata."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watched_at: datetime
    rating: int
    runtime_minutes: int | None = None
    genre_ids: tuple[int, ...] = ()
    director: str | None = None
    top_cast: tuple[str, ...] = ()
    budget: int | None = None
    vote_count: int | None = None
    watch_format: str | None = None
    is_favorite: bool = False
    vote_average: float | None = None
    original_language: str | None = None
    would_not_rewatch: bool = False
    watched_with: tuple[str, ...] = ()
    tags: tuple[str, ...] = ()

    @property
    def watched_date(self) -> date:
        """Return UTC calendar date of the watch."""
        dt = self.watched_at
        utc_dt = dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt.astimezone(UTC)
        return utc_dt.date()


@dataclass(frozen=True, slots=True)
class PeakMonth:
    """Busiest calendar month in the wrapped period."""

    month: int
    month_name: str
    watch_count: int


@dataclass(frozen=True, slots=True)
class CinephileArchetype:
    """Deterministic cinephile persona derived from viewing habits."""

    title: str
    tagline: str


@dataclass(frozen=True, slots=True)
class PosterSample:
    """Compact non-interactive poster reference for Wrapped visual galleries."""

    movie_id: str
    title: str
    poster_url: str | None


@dataclass(frozen=True, slots=True)
class WatchBookend:
    """First or latest watch in the Wrapped period."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watched_date: date
    rating: int


@dataclass(frozen=True, slots=True)
class WrappedGenreStat:
    """Genre breakdown enriched with a deduplicated representative film poster."""

    genre_id: int
    genre_name: str
    watch_count: int
    average_rating: float
    representative_title: str | None = None
    representative_poster_url: str | None = None


@dataclass(frozen=True, slots=True)
class PersonStat:
    """Director or cast member frequency and rating summary."""

    name: str
    watch_count: int
    average_rating: float
    sample_movies: tuple[PosterSample, ...] = ()


@dataclass(frozen=True, slots=True)
class EraSpan:
    """Oldest vs. newest release year span across watched movies."""

    oldest_year: int
    oldest_title: str
    newest_year: int
    newest_title: str
    oldest_poster_url: str | None = None
    newest_poster_url: str | None = None


@dataclass(frozen=True, slots=True)
class MovieHighlight:
    """Single-movie superlative highlight (blockbuster or hidden gem)."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    metric_label: str


@dataclass(frozen=True, slots=True)
class FormatCount:
    """Watch count by viewing format."""

    watch_format: str
    count: int


@dataclass(frozen=True, slots=True)
class PodiumMovie:
    """Top-rated / favorite movie in the Wrapped podium."""

    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    rating: int
    is_favorite: bool
    watch_count: int


@dataclass(frozen=True, slots=True)
class WrappedReport:
    """Complete deterministic Year-in-Review Wrapped payload."""

    selected_year: int | None
    scope: WrappedScope
    available_years: tuple[int, ...]
    total_watches: int
    unique_movies: int
    total_rewatches: int
    total_runtime_minutes: int
    total_hours: float
    average_rating: float
    longest_streak_days: int
    peak_month: PeakMonth | None
    genres: tuple[WrappedGenreStat, ...]
    archetype: CinephileArchetype
    top_directors: tuple[PersonStat, ...]
    top_cast: tuple[PersonStat, ...]
    era_span: EraSpan | None
    biggest_blockbuster: MovieHighlight | None
    hidden_gem: MovieHighlight | None
    format_breakdown: tuple[FormatCount, ...]
    podium: tuple[PodiumMovie, ...]
    slides_available: tuple[str, ...]
    first_watch: WatchBookend | None = None
    latest_watch: WatchBookend | None = None
    opening_posters: tuple[PosterSample, ...] = ()
    top_genre_posters: tuple[PosterSample, ...] = ()
    rhythm: RhythmChapter | None = None
    hits: HitsChapter | None = None
    duds: DudsChapter | None = None
    hot_takes: HotTakesChapter | None = None
    crew: CrewChapter | None = None
    world_passport: WorldPassport | None = None
