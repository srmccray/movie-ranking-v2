"""Pydantic response DTOs and mapper for /api/v1/analytics/wrapped."""

from __future__ import annotations

from datetime import date

from pydantic import BaseModel

from analytics.wrapped_chapter_dtos import (
    CrewChapterDTO,
    DudsChapterDTO,
    HitsChapterDTO,
    HotTakesChapterDTO,
    MarathonDayDTO,
    MovieHighlightDTO,
    PersonStatDTO,
    PosterSampleDTO,
    RhythmChapterDTO,
    WorldLanguageStatDTO,
    WorldPassportDTO,
    WrappedTagStatDTO,
)
from analytics.wrapped_models import (
    MovieHighlight,
    PersonStat,
    PosterSample,
    WrappedReport,
    WrappedScope,
)


class PeakMonthDTO(BaseModel):
    month: int
    month_name: str
    watch_count: int


class CinephileArchetypeDTO(BaseModel):
    title: str
    tagline: str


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


class EraSpanDTO(BaseModel):
    oldest_year: int
    oldest_title: str
    newest_year: int
    newest_title: str
    oldest_poster_url: str | None
    newest_poster_url: str | None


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
    rhythm: RhythmChapterDTO | None
    hits: HitsChapterDTO | None
    duds: DudsChapterDTO | None
    hot_takes: HotTakesChapterDTO | None
    crew: CrewChapterDTO | None
    world_passport: WorldPassportDTO | None


def _posters_dto(items: tuple[PosterSample, ...]) -> list[PosterSampleDTO]:
    return [
        PosterSampleDTO(movie_id=m.movie_id, title=m.title, poster_url=m.poster_url)
        for m in items
    ]


def _highlight_dto(h: MovieHighlight | None) -> MovieHighlightDTO | None:
    if h is None:
        return None
    return MovieHighlightDTO(
        movie_id=h.movie_id,
        title=h.title,
        year=h.year,
        poster_url=h.poster_url,
        metric_label=h.metric_label,
    )


def _person_dto(p: PersonStat) -> PersonStatDTO:
    return PersonStatDTO(
        name=p.name,
        watch_count=p.watch_count,
        average_rating=p.average_rating,
        sample_movies=_posters_dto(p.sample_movies),
    )


def wrapped_report_to_dto(report: WrappedReport) -> WrappedResponseDTO:
    """Convert pure WrappedReport dataclass into WrappedResponseDTO."""
    rhy = report.rhythm
    hits = report.hits
    duds = report.duds
    ht = report.hot_takes
    crew = report.crew
    wp = report.world_passport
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
        top_directors=[_person_dto(p) for p in report.top_directors],
        top_cast=[_person_dto(p) for p in report.top_cast],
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
        biggest_blockbuster=_highlight_dto(report.biggest_blockbuster),
        hidden_gem=_highlight_dto(report.hidden_gem),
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
        opening_posters=_posters_dto(report.opening_posters),
        top_genre_posters=_posters_dto(report.top_genre_posters),
        rhythm=(
            RhythmChapterDTO(
                signature_weekday=rhy.signature_weekday,
                weekday_counts=list(rhy.weekday_counts),
                marathon_day=(
                    MarathonDayDTO(
                        date=rhy.marathon_day.date,
                        watch_count=rhy.marathon_day.watch_count,
                        total_minutes=rhy.marathon_day.total_minutes,
                        posters=_posters_dto(rhy.marathon_day.posters),
                    )
                    if rhy.marathon_day
                    else None
                ),
                longest_movie=_highlight_dto(rhy.longest_movie),
                shortest_movie=_highlight_dto(rhy.shortest_movie),
            )
            if rhy
            else None
        ),
        hits=(
            HitsChapterDTO(
                five_star_count=hits.five_star_count,
                hit_rate_pct=hits.hit_rate_pct,
                movies=_posters_dto(hits.movies),
            )
            if hits
            else None
        ),
        duds=(
            DudsChapterDTO(
                mode=duds.mode,
                title=duds.title,
                count=duds.count,
                wasted_hours=duds.wasted_hours,
                one_and_done_count=duds.one_and_done_count,
                movies=_posters_dto(duds.movies),
            )
            if duds
            else None
        ),
        hot_takes=(
            HotTakesChapterDTO(
                persona_title=ht.persona_title,
                mean_delta=ht.mean_delta,
                compared_count=ht.compared_count,
                underrated_gem=_highlight_dto(ht.underrated_gem),
                hot_take=_highlight_dto(ht.hot_take),
            )
            if ht
            else None
        ),
        crew=(
            CrewChapterDTO(
                top_companion=_person_dto(crew.top_companion) if crew.top_companion else None,
                companions=[_person_dto(c) for c in crew.companions],
                solo_pct=crew.solo_pct,
                crew_pct=crew.crew_pct,
                top_tags=[
                    WrappedTagStatDTO(tag=t.tag, watch_count=t.watch_count)
                    for t in crew.top_tags
                ],
            )
            if crew
            else None
        ),
        world_passport=(
            WorldPassportDTO(
                language_count=wp.language_count,
                non_english_pct=wp.non_english_pct,
                top_languages=[
                    WorldLanguageStatDTO(
                        language=lang.language,
                        watch_count=lang.watch_count,
                        share_pct=lang.share_pct,
                    )
                    for lang in wp.top_languages
                ],
            )
            if wp
            else None
        ),
    )
