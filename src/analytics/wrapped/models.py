"""Pure domain value objects for Year-in-Review (Wrapped) analytics."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Literal

from analytics.domain import AnalyticsWatchSample

WrappedScope = Literal["year", "all"]
WrappedWatchSample = AnalyticsWatchSample


@dataclass(frozen=True, slots=True)
class MarathonDay:
    """Single busiest day in the Wrapped period."""

    date: str
    watch_count: int
    total_minutes: int
    posters: tuple[PosterSample, ...]


@dataclass(frozen=True, slots=True)
class RhythmChapter:
    """Viewing rhythm, marathon day, and runtime extremes."""

    signature_weekday: str
    weekday_counts: tuple[int, ...]
    marathon_day: MarathonDay | None
    longest_movie: MovieHighlight | None
    shortest_movie: MovieHighlight | None


@dataclass(frozen=True, slots=True)
class HitsChapter:
    """5-star hits spotlight."""

    five_star_count: int
    hit_rate_pct: float
    movies: tuple[PosterSample, ...]


@dataclass(frozen=True, slots=True)
class DudsChapter:
    """1-star duds or tough-watches fallback chapter."""

    mode: Literal["one_star", "tough_watches"]
    title: str
    count: int
    wasted_hours: float
    one_and_done_count: int
    movies: tuple[PosterSample, ...]


@dataclass(frozen=True, slots=True)
class HotTakesChapter:
    """Critic hot takes vs TMDB consensus."""

    persona_title: str
    mean_delta: float
    compared_count: int
    underrated_gem: MovieHighlight | None
    hot_take: MovieHighlight | None


@dataclass(frozen=True, slots=True)
class WrappedTagStat:
    """Top tag frequency inside Wrapped."""

    tag: str
    watch_count: int


@dataclass(frozen=True, slots=True)
class CrewChapter:
    """Viewing companions and top tags breakdown."""

    top_companion: PersonStat | None
    companions: tuple[PersonStat, ...]
    solo_pct: float
    crew_pct: float
    top_tags: tuple[WrappedTagStat, ...]


@dataclass(frozen=True, slots=True)
class WorldLanguageStat:
    """Language share inside World Passport."""

    language: str
    watch_count: int
    share_pct: float


@dataclass(frozen=True, slots=True)
class WorldPassport:
    """World cinema passport summary for the Eras chapter."""

    language_count: int
    non_english_pct: float
    top_languages: tuple[WorldLanguageStat, ...]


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
    rating: float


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
    rating: float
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
