"""Pydantic response DTOs and mapper for /api/v1/analytics/wrapped."""

from __future__ import annotations

from datetime import date

from pydantic import BaseModel

from analytics.wrapped_models import WrappedReport, WrappedScope


class PeakMonthDTO(BaseModel):
    month: int
    month_name: str
    watch_count: int


class CinephileArchetypeDTO(BaseModel):
    title: str
    tagline: str


class PosterSampleDTO(BaseModel):
    movie_id: str
    title: str
    poster_url: str | None


class WatchBookendDTO(BaseModel):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    watched_date: date
    rating: int


class WrappedGenreStatDTO(BaseModel):
    genre_id: int
    genre_name: str
    watch_count: int
    average_rating: float
    representative_title: str | None
    representative_poster_url: str | None


class PersonStatDTO(BaseModel):
    name: str
    watch_count: int
    average_rating: float
    sample_movies: list[PosterSampleDTO]


class EraSpanDTO(BaseModel):
    oldest_year: int
    oldest_title: str
    newest_year: int
    newest_title: str
    oldest_poster_url: str | None
    newest_poster_url: str | None


class MovieHighlightDTO(BaseModel):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    metric_label: str


class FormatCountDTO(BaseModel):
    watch_format: str
    count: int


class PodiumMovieDTO(BaseModel):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    rating: int
    is_favorite: bool
    watch_count: int


class WrappedResponseDTO(BaseModel):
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


def wrapped_report_to_dto(report: WrappedReport) -> WrappedResponseDTO:
    """Convert pure WrappedReport dataclass into WrappedResponseDTO."""
    return WrappedResponseDTO(
        selected_year=report.selected_year,
        scope=report.scope,
        available_years=list(report.available_years),
        total_watches=report.total_watches,
        unique_movies=report.unique_movies,
        total_rewatches=report.total_rewatches,
        total_runtime_minutes=report.total_runtime_minutes,
        total_hours=report.total_hours,
        average_rating=report.average_rating,
        longest_streak_days=report.longest_streak_days,
        peak_month=(
            PeakMonthDTO(
                month=report.peak_month.month,
                month_name=report.peak_month.month_name,
                watch_count=report.peak_month.watch_count,
            )
            if report.peak_month
            else None
        ),
        genres=[
            WrappedGenreStatDTO(
                genre_id=g.genre_id,
                genre_name=g.genre_name,
                watch_count=g.watch_count,
                average_rating=g.average_rating,
                representative_title=g.representative_title,
                representative_poster_url=g.representative_poster_url,
            )
            for g in report.genres
        ],
        archetype=CinephileArchetypeDTO(
            title=report.archetype.title,
            tagline=report.archetype.tagline,
        ),
        top_directors=[
            PersonStatDTO(
                name=p.name,
                watch_count=p.watch_count,
                average_rating=p.average_rating,
                sample_movies=[
                    PosterSampleDTO(
                        movie_id=m.movie_id, title=m.title, poster_url=m.poster_url
                    )
                    for m in p.sample_movies
                ],
            )
            for p in report.top_directors
        ],
        top_cast=[
            PersonStatDTO(
                name=p.name,
                watch_count=p.watch_count,
                average_rating=p.average_rating,
                sample_movies=[
                    PosterSampleDTO(
                        movie_id=m.movie_id, title=m.title, poster_url=m.poster_url
                    )
                    for m in p.sample_movies
                ],
            )
            for p in report.top_cast
        ],
        era_span=(
            EraSpanDTO(
                oldest_year=report.era_span.oldest_year,
                oldest_title=report.era_span.oldest_title,
                newest_year=report.era_span.newest_year,
                newest_title=report.era_span.newest_title,
                oldest_poster_url=report.era_span.oldest_poster_url,
                newest_poster_url=report.era_span.newest_poster_url,
            )
            if report.era_span
            else None
        ),
        biggest_blockbuster=(
            MovieHighlightDTO(
                movie_id=report.biggest_blockbuster.movie_id,
                title=report.biggest_blockbuster.title,
                year=report.biggest_blockbuster.year,
                poster_url=report.biggest_blockbuster.poster_url,
                metric_label=report.biggest_blockbuster.metric_label,
            )
            if report.biggest_blockbuster
            else None
        ),
        hidden_gem=(
            MovieHighlightDTO(
                movie_id=report.hidden_gem.movie_id,
                title=report.hidden_gem.title,
                year=report.hidden_gem.year,
                poster_url=report.hidden_gem.poster_url,
                metric_label=report.hidden_gem.metric_label,
            )
            if report.hidden_gem
            else None
        ),
        format_breakdown=[
            FormatCountDTO(watch_format=f.watch_format, count=f.count)
            for f in report.format_breakdown
        ],
        podium=[
            PodiumMovieDTO(
                movie_id=m.movie_id,
                title=m.title,
                year=m.year,
                poster_url=m.poster_url,
                rating=m.rating,
                is_favorite=m.is_favorite,
                watch_count=m.watch_count,
            )
            for m in report.podium
        ],
        slides_available=list(report.slides_available),
        first_watch=(
            WatchBookendDTO(
                movie_id=report.first_watch.movie_id,
                title=report.first_watch.title,
                year=report.first_watch.year,
                poster_url=report.first_watch.poster_url,
                watched_date=report.first_watch.watched_date,
                rating=report.first_watch.rating,
            )
            if report.first_watch
            else None
        ),
        latest_watch=(
            WatchBookendDTO(
                movie_id=report.latest_watch.movie_id,
                title=report.latest_watch.title,
                year=report.latest_watch.year,
                poster_url=report.latest_watch.poster_url,
                watched_date=report.latest_watch.watched_date,
                rating=report.latest_watch.rating,
            )
            if report.latest_watch
            else None
        ),
        opening_posters=[
            PosterSampleDTO(movie_id=m.movie_id, title=m.title, poster_url=m.poster_url)
            for m in report.opening_posters
        ],
        top_genre_posters=[
            PosterSampleDTO(movie_id=m.movie_id, title=m.title, poster_url=m.poster_url)
            for m in report.top_genre_posters
        ],
    )
