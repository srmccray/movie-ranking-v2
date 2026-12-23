"""Pure 10-chapter adaptive Wrapped aggregators (ADR-0007, TASK-0062)."""

from __future__ import annotations

import calendar
from collections import Counter, defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

from analytics.wrapped_models import (
    MovieHighlight,
    PersonStat,
    PosterSample,
    WrappedWatchSample,
)
from analytics.wrapped_posters import select_person_sample_movies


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


def _unique_posters(
    samples: Sequence[WrappedWatchSample], *, limit: int = 6
) -> tuple[PosterSample, ...]:
    seen: set[str] = set()
    items: list[PosterSample] = []
    for s in samples:
        if s.movie_id in seen:
            continue
        seen.add(s.movie_id)
        items.append(PosterSample(movie_id=s.movie_id, title=s.title, poster_url=s.poster_url))
        if len(items) >= limit:
            break
    return tuple(items)


def compute_rhythm_chapter(scoped: Sequence[WrappedWatchSample]) -> RhythmChapter | None:
    """Compute Viewing Rhythm chapter when at least 2 watches exist."""
    if len(scoped) < 2:
        return None
    wd_counts = Counter(s.watched_date.weekday() for s in scoped)
    counts_tuple = tuple(wd_counts.get(i, 0) for i in range(7))
    top_wd = max(range(7), key=lambda i: (counts_tuple[i], -i))

    by_day: dict[str, list[WrappedWatchSample]] = defaultdict(list)
    for s in scoped:
        by_day[s.watched_date.isoformat()].append(s)
    marathon = None
    multi_days = [(day, items) for day, items in by_day.items() if len(items) >= 2]
    if multi_days:
        best_day, best_items = max(
            multi_days,
            key=lambda kv: (len(kv[1]), sum(x.runtime_minutes or 0 for x in kv[1]), kv[0]),
        )
        marathon = MarathonDay(
            date=best_day,
            watch_count=len(best_items),
            total_minutes=sum(x.runtime_minutes or 0 for x in best_items),
            posters=_unique_posters(best_items, limit=4),
        )

    timed = [s for s in scoped if s.runtime_minutes is not None and s.runtime_minutes > 0]
    longest = None
    shortest = None
    if timed:
        l_pick = max(timed, key=lambda s: (s.runtime_minutes or 0, s.rating, s.title))
        s_pick = min(timed, key=lambda s: (s.runtime_minutes or 0, -s.rating, s.title))
        longest = MovieHighlight(
            movie_id=l_pick.movie_id,
            title=l_pick.title,
            year=l_pick.year,
            poster_url=l_pick.poster_url,
            metric_label=f"{l_pick.runtime_minutes}m",
        )
        if s_pick.movie_id != l_pick.movie_id:
            shortest = MovieHighlight(
                movie_id=s_pick.movie_id,
                title=s_pick.title,
                year=s_pick.year,
                poster_url=s_pick.poster_url,
                metric_label=f"{s_pick.runtime_minutes}m",
            )

    return RhythmChapter(
        signature_weekday=calendar.day_name[top_wd],
        weekday_counts=counts_tuple,
        marathon_day=marathon,
        longest_movie=longest,
        shortest_movie=shortest,
    )


def compute_hits_chapter(scoped: Sequence[WrappedWatchSample]) -> HitsChapter | None:
    """Compute 5-Star Hits chapter when at least one 5-star watch exists."""
    hits = [s for s in scoped if s.rating == 5]
    if not hits:
        return None
    ordered = sorted(
        hits,
        key=lambda s: (-int(s.is_favorite), -s.watched_date.toordinal(), s.title),
    )
    return HitsChapter(
        five_star_count=len(hits),
        hit_rate_pct=round((len(hits) / len(scoped)) * 100, 1),
        movies=_unique_posters(ordered, limit=6),
    )


def compute_duds_chapter(scoped: Sequence[WrappedWatchSample]) -> DudsChapter | None:
    """Compute 1-Star Duds with 2-star/would_not_rewatch fallback, else None."""
    if not scoped:
        return None
    one_stars = [s for s in scoped if s.rating == 1]
    one_and_done = sum(1 for s in scoped if s.would_not_rewatch)
    if one_stars:
        pool = one_stars
        mode: Literal["one_star", "tough_watches"] = "one_star"
        title = "One-Star Duds"
    else:
        tough = [s for s in scoped if s.rating == 2 or s.would_not_rewatch]
        if not tough:
            return None
        pool = tough
        mode = "tough_watches"
        title = "Tough Watches"

    ordered = sorted(pool, key=lambda s: (s.rating, -s.watched_date.toordinal(), s.title))
    wasted_hours = round(sum(s.runtime_minutes or 0 for s in pool) / 60.0, 1)
    return DudsChapter(
        mode=mode,
        title=title,
        count=len(pool),
        wasted_hours=wasted_hours,
        one_and_done_count=one_and_done,
        movies=_unique_posters(ordered, limit=6),
    )


def compute_hot_takes_chapter(scoped: Sequence[WrappedWatchSample]) -> HotTakesChapter | None:
    """Compute Critic Hot Takes chapter when any watch diverges >= 0.5 from TMDB."""
    deltas: list[tuple[float, WrappedWatchSample, float]] = []
    for s in scoped:
        if s.vote_average is not None and s.vote_average > 0:
            tmdb_five = round(s.vote_average / 2.0, 2)
            delta = round(s.rating - tmdb_five, 2)
            deltas.append((delta, s, tmdb_five))
    if not any(abs(d) >= 0.5 for d, _, _ in deltas):
        return None

    mean_delta = round(sum(d for d, _, _ in deltas) / len(deltas), 2)
    if mean_delta >= 0.5:
        persona = "Generous Optimist"
    elif mean_delta <= -0.5:
        persona = "Sharp-Eyed Critic"
    else:
        persona = "Balanced Contrarian"

    pos = [item for item in deltas if item[0] > 0]
    neg = [item for item in deltas if item[0] < 0]
    gem = None
    if pos:
        d, s, tmdb_five = max(pos, key=lambda x: (x[0], x[1].rating, x[1].title))
        gem = MovieHighlight(
            movie_id=s.movie_id,
            title=s.title,
            year=s.year,
            poster_url=s.poster_url,
            metric_label=f"You {s.rating}★ vs TMDB {tmdb_five:.1f}★ (+{d:.1f})",
        )
    take = None
    if neg:
        d, s, tmdb_five = min(neg, key=lambda x: (x[0], -x[1].rating, x[1].title))
        take = MovieHighlight(
            movie_id=s.movie_id,
            title=s.title,
            year=s.year,
            poster_url=s.poster_url,
            metric_label=f"You {s.rating}★ vs TMDB {tmdb_five:.1f}★ ({d:.1f})",
        )
    return HotTakesChapter(
        persona_title=persona,
        mean_delta=mean_delta,
        compared_count=len(deltas),
        underrated_gem=gem,
        hot_take=take,
    )


def compute_crew_chapter(scoped: Sequence[WrappedWatchSample]) -> CrewChapter | None:
    """Compute Movie Crew & Tags chapter when companions or tags are present."""
    if not scoped:
        return None
    solo_count = sum(1 for s in scoped if not any(w.strip() for w in s.watched_with))
    total = len(scoped)
    solo_pct = round((solo_count / total) * 100, 1)
    crew_pct = round(max(0.0, 100.0 - solo_pct), 1)

    grouped: dict[str, list[WrappedWatchSample]] = defaultdict(list)
    display_names: dict[str, str] = {}
    for s in scoped:
        seen_in_watch: set[str] = set()
        for raw_name in s.watched_with:
            clean = raw_name.strip()
            if not clean:
                continue
            low = clean.lower()
            if low in seen_in_watch:
                continue
            seen_in_watch.add(low)
            display_names.setdefault(low, clean)
            grouped[low].append(s)

    companions = tuple(
        sorted(
            (
                PersonStat(
                    name=display_names[low],
                    watch_count=len(items),
                    average_rating=round(sum(x.rating for x in items) / len(items), 2),
                    sample_movies=select_person_sample_movies(items, limit=3),
                )
                for low, items in grouped.items()
            ),
            key=lambda p: (-p.watch_count, -p.average_rating, p.name.lower()),
        )[:5]
    )

    seen_movie_tags: set[str] = set()
    tag_counts: Counter[str] = Counter()
    for s in scoped:
        if s.movie_id in seen_movie_tags:
            continue
        seen_movie_tags.add(s.movie_id)
        for t in s.tags:
            if t.strip():
                tag_counts[t.strip()] += 1
    top_tags = tuple(
        WrappedTagStat(tag=t, watch_count=c)
        for t, c in sorted(tag_counts.items(), key=lambda kv: (-kv[1], kv[0]))[:8]
    )

    if not companions and not top_tags:
        return None
    return CrewChapter(
        top_companion=companions[0] if companions else None,
        companions=companions,
        solo_pct=solo_pct,
        crew_pct=crew_pct,
        top_tags=top_tags,
    )


def compute_world_passport(scoped: Sequence[WrappedWatchSample]) -> WorldPassport | None:
    """Compute World Passport language stats for the Eras chapter."""
    langs = [
        s.original_language.strip().lower()
        for s in scoped
        if s.original_language and s.original_language.strip()
    ]
    if not langs:
        return None
    counts = Counter(langs)
    total = len(langs)
    non_en = sum(c for lang, c in counts.items() if lang != "en")
    top_langs = tuple(
        WorldLanguageStat(
            language=lang,
            watch_count=c,
            share_pct=round((c / total) * 100, 1),
        )
        for lang, c in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:5]
    )
    return WorldPassport(
        language_count=len(counts),
        non_english_pct=round((non_en / total) * 100, 1),
        top_languages=top_langs,
    )
