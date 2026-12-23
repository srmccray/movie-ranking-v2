"""Pure domain aggregator for Year-in-Review (Wrapped) analytics (PRD-0012, ADR-0026)."""

from __future__ import annotations

import calendar
from collections import Counter, defaultdict
from collections.abc import Sequence
from datetime import UTC, datetime

from analytics.domain import (
    GenreStat,
    WatchAnalyticsSample,
    compute_genre_breakdown,
    longest_streak,
)
from analytics.wrapped_chapters import (
    compute_crew_chapter,
    compute_duds_chapter,
    compute_hits_chapter,
    compute_hot_takes_chapter,
    compute_rhythm_chapter,
    compute_world_passport,
)
from analytics.wrapped_models import (
    CinephileArchetype,
    EraSpan,
    FormatCount,
    MovieHighlight,
    PeakMonth,
    PersonStat,
    PodiumMovie,
    WrappedReport,
    WrappedScope,
    WrappedWatchSample,
)
from analytics.wrapped_posters import (
    curate_genre_posters,
    select_bookends,
    select_opening_posters,
    select_person_sample_movies,
)

__all__ = [
    "CinephileArchetype",
    "EraSpan",
    "FormatCount",
    "MovieHighlight",
    "PeakMonth",
    "PersonStat",
    "PodiumMovie",
    "WrappedReport",
    "WrappedScope",
    "WrappedWatchSample",
    "compute_wrapped_report",
]


def _derive_archetype(
    genres: Sequence[GenreStat],
    *,
    total_watches: int,
    total_rewatches: int,
    average_rating: float,
) -> CinephileArchetype:
    if total_watches == 0:
        return CinephileArchetype(
            title="Opening Night",
            tagline="Log your first watch to unlock your cinephile aura.",
        )
    if total_rewatches >= max(2, total_watches // 3):
        return CinephileArchetype(
            title="Comfort Rewatch Loyalist",
            tagline="You return to the films that moved you most.",
        )
    top_genre = genres[0].genre_name if genres else "Cinema"
    if average_rating >= 4.2:
        return CinephileArchetype(
            title=f"{top_genre} Connoisseur",
            tagline=f"Sharp taste with a strong pull toward {top_genre}.",
        )
    return CinephileArchetype(
        title=f"{top_genre} Explorer",
        tagline=f"Curious, wide-ranging, and led by {top_genre}.",
    )


def _compute_people_stats(
    samples: Sequence[WrappedWatchSample], *, is_cast: bool, limit: int
) -> tuple[PersonStat, ...]:
    grouped: dict[str, list[WrappedWatchSample]] = defaultdict(list)
    for s in samples:
        names = s.top_cast if is_cast else ((s.director,) if s.director else ())
        for raw_name in names:
            name = raw_name.strip()
            if name:
                grouped[name].append(s)
    ranked = sorted(
        grouped.items(),
        key=lambda item: (
            -len(item[1]),
            -round(sum(x.rating for x in item[1]) / len(item[1]), 2),
            item[0],
        ),
    )[:limit]
    return tuple(
        PersonStat(
            name=name,
            watch_count=len(items),
            average_rating=round(sum(x.rating for x in items) / len(items), 2),
            sample_movies=select_person_sample_movies(items, limit=3),
        )
        for name, items in ranked
    )


def _compute_era_span(samples: Sequence[WrappedWatchSample]) -> EraSpan | None:
    by_movie: dict[str, tuple[int, str, str | None]] = {}
    for s in samples:
        if s.year is not None:
            prev = by_movie.get(s.movie_id)
            if prev is None or (prev[2] is None and s.poster_url is not None):
                by_movie[s.movie_id] = (s.year, s.title, s.poster_url)
    if len(by_movie) < 2:
        return None
    oldest = min(by_movie.values(), key=lambda pair: (pair[0], pair[1]))
    newest = max(by_movie.values(), key=lambda pair: (pair[0], pair[1]))
    return EraSpan(
        oldest_year=oldest[0],
        oldest_title=oldest[1],
        newest_year=newest[0],
        newest_title=newest[1],
        oldest_poster_url=oldest[2],
        newest_poster_url=newest[2],
    )


def _compute_highlights(
    samples: Sequence[WrappedWatchSample],
) -> tuple[MovieHighlight | None, MovieHighlight | None]:
    blockbuster_candidates = [s for s in samples if (s.budget or 0) > 0]
    blockbuster = None
    if blockbuster_candidates:
        top_b = max(blockbuster_candidates, key=lambda s: (s.budget or 0, s.rating, s.title))
        millions = round((top_b.budget or 0) / 1_000_000)
        label = f"${millions}M budget" if millions >= 1 else f"${top_b.budget:,} budget"
        blockbuster = MovieHighlight(
            movie_id=top_b.movie_id,
            title=top_b.title,
            year=top_b.year,
            poster_url=top_b.poster_url,
            metric_label=label,
        )

    gem_candidates = [s for s in samples if s.rating >= 4 and (s.vote_count or 0) > 0]
    hidden_gem = None
    if gem_candidates:
        top_g = min(gem_candidates, key=lambda s: (s.vote_count or 0, -s.rating, s.title))
        if blockbuster is None or top_g.movie_id != blockbuster.movie_id:
            hidden_gem = MovieHighlight(
                movie_id=top_g.movie_id,
                title=top_g.title,
                year=top_g.year,
                poster_url=top_g.poster_url,
                metric_label=f"{top_g.rating} ★ · {top_g.vote_count:,} TMDB votes",
            )
    return blockbuster, hidden_gem


def _compute_podium(samples: Sequence[WrappedWatchSample]) -> tuple[PodiumMovie, ...]:
    watch_counts: Counter[str] = Counter(s.movie_id for s in samples)
    best_by_movie: dict[str, WrappedWatchSample] = {}
    for s in samples:
        prev = best_by_movie.get(s.movie_id)
        if prev is None or s.rating > prev.rating:
            best_by_movie[s.movie_id] = s
    ranked = sorted(
        best_by_movie.values(),
        key=lambda s: (-int(s.is_favorite), -s.rating, -watch_counts[s.movie_id], s.title),
    )[:5]
    return tuple(
        PodiumMovie(
            movie_id=s.movie_id,
            title=s.title,
            year=s.year,
            poster_url=s.poster_url,
            rating=s.rating,
            is_favorite=s.is_favorite,
            watch_count=watch_counts[s.movie_id],
        )
        for s in ranked
    )


def compute_wrapped_report(
    samples: Sequence[WrappedWatchSample],
    *,
    requested_year: int | None,
    scope: WrappedScope,
    genre_names_map: dict[int, str],
    default_year: int | None = None,
) -> WrappedReport:
    """Compute a deterministic Year-in-Review report for a year or all-time."""
    fallback_year = default_year if default_year is not None else datetime.now(UTC).year
    available_years = tuple(sorted({s.watched_date.year for s in samples}, reverse=True))
    selected_year: int | None
    if scope == "all":
        selected_year = None
        scoped = list(samples)
    else:
        selected_year = (
            requested_year
            if requested_year is not None
            else (available_years[0] if available_years else fallback_year)
        )
        scoped = [s for s in samples if s.watched_date.year == selected_year]

    if not scoped:
        return WrappedReport(
            selected_year=selected_year,
            scope=scope,
            available_years=available_years,
            total_watches=0,
            unique_movies=0,
            total_rewatches=0,
            total_runtime_minutes=0,
            total_hours=0.0,
            average_rating=0.0,
            longest_streak_days=0,
            peak_month=None,
            genres=(),
            archetype=_derive_archetype((), total_watches=0, total_rewatches=0, average_rating=0.0),
            top_directors=(),
            top_cast=(),
            era_span=None,
            biggest_blockbuster=None,
            hidden_gem=None,
            format_breakdown=(),
            podium=(),
            slides_available=(),
        )

    unique_movies = len({s.movie_id for s in scoped})
    total_watches = len(scoped)
    total_rewatches = max(0, total_watches - unique_movies)
    total_runtime = sum(s.runtime_minutes or 0 for s in scoped)
    total_hours = round(total_runtime / 60.0, 1)
    avg_rating = round(sum(s.rating for s in scoped) / total_watches, 2)
    streak = longest_streak({s.watched_date for s in scoped})

    month_counts: Counter[int] = Counter(s.watched_date.month for s in scoped)
    top_month_num, top_month_count = min(month_counts.items(), key=lambda pair: (-pair[1], pair[0]))
    peak_month = PeakMonth(
        month=top_month_num,
        month_name=calendar.month_name[top_month_num],
        watch_count=top_month_count,
    )

    analytics_samples = [
        WatchAnalyticsSample(
            movie_id=s.movie_id,
            watched_at=s.watched_at,
            rating=s.rating,
            genre_ids=s.genre_ids,
            runtime_minutes=s.runtime_minutes,
        )
        for s in scoped
    ]
    base_genres = tuple(compute_genre_breakdown(analytics_samples, genre_names_map)[:6])
    genres, top_genre_posters = curate_genre_posters(scoped, base_genres, triptych_limit=3)
    archetype = _derive_archetype(
        base_genres,
        total_watches=total_watches,
        total_rewatches=total_rewatches,
        average_rating=avg_rating,
    )
    first_watch, latest_watch = select_bookends(scoped)
    opening_posters = select_opening_posters(scoped, limit=8)
    top_directors = _compute_people_stats(scoped, is_cast=False, limit=3)
    top_cast = _compute_people_stats(scoped, is_cast=True, limit=5)
    era_span = _compute_era_span(scoped)
    blockbuster, hidden_gem = _compute_highlights(scoped)

    fmt_counts: Counter[str] = Counter(s.watch_format for s in scoped if s.watch_format)
    format_breakdown = tuple(
        FormatCount(watch_format=fmt, count=count)
        for fmt, count in sorted(fmt_counts.items(), key=lambda item: (-item[1], item[0]))
    )
    podium = _compute_podium(scoped)
    rhythm = compute_rhythm_chapter(scoped)
    hits = compute_hits_chapter(scoped)
    duds = compute_duds_chapter(scoped)
    hot_takes = compute_hot_takes_chapter(scoped)
    crew = compute_crew_chapter(scoped)
    world_passport = compute_world_passport(scoped)

    slides: list[str] = ["opening"]
    if rhythm:
        slides.append("rhythm")
    if genres:
        slides.append("genres")
    if hits:
        slides.append("hits")
    if duds:
        slides.append("duds")
    if hot_takes:
        slides.append("hot_takes")
    if top_directors or top_cast:
        slides.append("credits")
    if crew:
        slides.append("crew")
    if era_span or blockbuster or hidden_gem or format_breakdown or world_passport:
        slides.append("eras")
    if podium:
        slides.append("podium")

    return WrappedReport(
        selected_year=selected_year,
        scope=scope,
        available_years=available_years,
        total_watches=total_watches,
        unique_movies=unique_movies,
        total_rewatches=total_rewatches,
        total_runtime_minutes=total_runtime,
        total_hours=total_hours,
        average_rating=avg_rating,
        longest_streak_days=streak,
        peak_month=peak_month,
        genres=genres,
        archetype=archetype,
        top_directors=top_directors,
        top_cast=top_cast,
        era_span=era_span,
        biggest_blockbuster=blockbuster,
        hidden_gem=hidden_gem,
        format_breakdown=format_breakdown,
        podium=podium,
        slides_available=tuple(slides),
        first_watch=first_watch,
        latest_watch=latest_watch,
        opening_posters=opening_posters,
        top_genre_posters=top_genre_posters,
        rhythm=rhythm,
        hits=hits,
        duds=duds,
        hot_takes=hot_takes,
        crew=crew,
        world_passport=world_passport,
    )
