"""Pydantic DTOs for the 10-chapter adaptive Wrapped sections (TASK-0062)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict


class _WrappedDTO(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class PosterSampleDTO(_WrappedDTO):
    movie_id: str
    title: str
    poster_url: str | None


class MovieHighlightDTO(_WrappedDTO):
    movie_id: str
    title: str
    year: int | None
    poster_url: str | None
    metric_label: str


class MarathonDayDTO(_WrappedDTO):
    date: str
    watch_count: int
    total_minutes: int
    posters: list[PosterSampleDTO]


class RhythmChapterDTO(_WrappedDTO):
    signature_weekday: str
    weekday_counts: list[int]
    marathon_day: MarathonDayDTO | None
    longest_movie: MovieHighlightDTO | None
    shortest_movie: MovieHighlightDTO | None


class HitsChapterDTO(_WrappedDTO):
    five_star_count: int
    hit_rate_pct: float
    movies: list[PosterSampleDTO]


class DudsChapterDTO(_WrappedDTO):
    mode: Literal["one_star", "tough_watches"]
    title: str
    count: int
    wasted_hours: float
    one_and_done_count: int
    movies: list[PosterSampleDTO]


class HotTakesChapterDTO(_WrappedDTO):
    persona_title: str
    mean_delta: float
    compared_count: int
    underrated_gem: MovieHighlightDTO | None
    hot_take: MovieHighlightDTO | None


class WrappedTagStatDTO(_WrappedDTO):
    tag: str
    watch_count: int


class PersonStatDTO(_WrappedDTO):
    name: str
    watch_count: int
    average_rating: float
    sample_movies: list[PosterSampleDTO]


class CrewChapterDTO(_WrappedDTO):
    top_companion: PersonStatDTO | None
    companions: list[PersonStatDTO]
    solo_pct: float
    crew_pct: float
    top_tags: list[WrappedTagStatDTO]


class WorldLanguageStatDTO(_WrappedDTO):
    language: str
    watch_count: int
    share_pct: float


class WorldPassportDTO(_WrappedDTO):
    language_count: int
    non_english_pct: float
    top_languages: list[WorldLanguageStatDTO]
