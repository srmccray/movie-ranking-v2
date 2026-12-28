"""Pydantic response DTOs and mapper for /api/v1/analytics/wrapped."""

from __future__ import annotations

from datetime import date

from analytics.wrapped_chapter_dtos import (
    CrewChapterDTO,
    DudsChapterDTO,
    HitsChapterDTO,
    HotTakesChapterDTO,
    MovieHighlightDTO,
    PersonStatDTO,
    PosterSampleDTO,
    RhythmChapterDTO,
    WorldPassportDTO,
    _WrappedDTO,
)
from analytics.wrapped_models import WrappedReport, WrappedScope


class PeakMonthDTO(_WrappedDTO):
    month: int
    month_name: str
    watch_count: int


class CinephileArchetypeDTO(_WrappedDTO):
    title: str
    tagline: str


class WatchBookendDTO(_WrappedDTO):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watched_date: date
    rating: float


class WrappedGenreStatDTO(_WrappedDTO):
    genre_id: int
    genre_name: str
    watch_count: int
    average_rating: float
    representative_title: str | None
    representative_poster_url: str | None


class EraSpanDTO(_WrappedDTO):
    oldest_year: int
    oldest_title: str
    newest_year: int
    newest_title: str
    oldest_poster_url: str | None
    newest_poster_url: str | None


class FormatCountDTO(_WrappedDTO):
    watch_format: str
    count: int


class PodiumMovieDTO(_WrappedDTO):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    rating: float
    is_favorite: bool
    watch_count: int


class WrappedResponseDTO(_WrappedDTO):
    """Year-in-Review Wrapped payload."""

    selected_year: int | None
    scope: WrappedScope
    available_years: list[int]
    total_watches: int
    unique_movies: int
    total_rewatches: int
    total_runtime_minutes: int
    total_hours: float
    average_rating: float
    longest_streak_days: int
    peak_month: PeakMonthDTO | None
    genres: list[WrappedGenreStatDTO]
    archetype: CinephileArchetypeDTO
    top_directors: list[PersonStatDTO]
    top_cast: list[PersonStatDTO]
    era_span: EraSpanDTO | None
    biggest_blockbuster: MovieHighlightDTO | None
    hidden_gem: MovieHighlightDTO | None
    format_breakdown: list[FormatCountDTO]
    podium: list[PodiumMovieDTO]
    slides_available: list[str]
    first_watch: WatchBookendDTO | None
    latest_watch: WatchBookendDTO | None
    opening_posters: list[PosterSampleDTO]
    top_genre_posters: list[PosterSampleDTO]
    rhythm: RhythmChapterDTO | None
    hits: HitsChapterDTO | None
    duds: DudsChapterDTO | None
    hot_takes: HotTakesChapterDTO | None
    crew: CrewChapterDTO | None
    world_passport: WorldPassportDTO | None


def wrapped_report_to_dto(report: WrappedReport) -> WrappedResponseDTO:
    """Convert pure WrappedReport dataclass into WrappedResponseDTO."""
    return WrappedResponseDTO.model_validate(report)
