"""Pure 10-chapter adaptive Wrapped aggregators (ADR-0007, TASK-0062)."""

from __future__ import annotations

import calendar
from collections import Counter, defaultdict
from collections.abc import Sequence
from typing import Literal

from analytics.dimensions import (
    apportion_percentages,
    compute_movie_tag_counts,
    compute_tmdb_deltas,
    group_companion_samples,
)
from analytics.wrapped.models import (
    CrewChapter,
    DudsChapter,
    HitsChapter,
    HotTakesChapter,
    MarathonDay,
    MovieHighlight,
    PersonStat,
    PosterSample,
    RhythmChapter,
    WorldLanguageStat,
    WorldPassport,
    WrappedTagStat,
    WrappedWatchSample,
)
from analytics.wrapped.posters import select_person_sample_movies

__all__ = [
    "CrewChapter",
    "DudsChapter",
    "HitsChapter",
    "HotTakesChapter",
    "MarathonDay",
    "RhythmChapter",
    "WorldLanguageStat",
    "WorldPassport",
    "WrappedTagStat",
    "compute_crew_chapter",
    "compute_duds_chapter",
    "compute_hits_chapter",
    "compute_hot_takes_chapter",
    "compute_rhythm_chapter",
    "compute_world_passport",
]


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
    """Compute Viewing Rhythm chapter when at least 2 dated watches exist."""
    dated = [s for s in scoped if s.has_exact_date]
    if len(dated) < 2:
        return None
    wd_counts = Counter(s.watched_date.weekday() for s in dated)
    counts_tuple = tuple(wd_counts.get(i, 0) for i in range(7))
    top_wd = max(range(7), key=lambda i: (counts_tuple[i], -i))

    by_day: dict[str, list[WrappedWatchSample]] = defaultdict(list)
    for s in dated:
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
    """Compute 1-Star Duds with <=2.0/would_not_rewatch fallback, else None."""
    if not scoped:
        return None
    one_stars = [s for s in scoped if s.rating <= 1.0]
    one_and_done = sum(1 for s in scoped if s.would_not_rewatch)
    if one_stars:
        pool = one_stars
        mode: Literal["one_star", "tough_watches"] = "one_star"
        title = "One-Star Duds"
    else:
        tough = [s for s in scoped if s.rating <= 2.0 or s.would_not_rewatch]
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
    deltas, mean_delta = compute_tmdb_deltas(scoped)
    if mean_delta is None or not any(abs(d) >= 0.5 for d, _, _ in deltas):
        return None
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
            metric_label=f"You {s.rating:g}★ vs TMDB {tmdb_five:.1f}★ (+{d:.1f})",
        )
    take = None
    if neg:
        d, s, tmdb_five = min(neg, key=lambda x: (x[0], -x[1].rating, x[1].title))
        take = MovieHighlight(
            movie_id=s.movie_id,
            title=s.title,
            year=s.year,
            poster_url=s.poster_url,
            metric_label=f"You {s.rating:g}★ vs TMDB {tmdb_five:.1f}★ ({d:.1f})",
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
    _, _, solo_pct, crew_pct, display_names, grouped = group_companion_samples(scoped)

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

    top_tags = tuple(
        WrappedTagStat(tag=t, watch_count=c) for t, c in compute_movie_tag_counts(scoped, limit=8)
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
    sorted_langs = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))
    lang_pcts = apportion_percentages([c for _, c in sorted_langs])
    top_langs = tuple(
        WorldLanguageStat(
            language=lang,
            watch_count=c,
            share_pct=pct,
        )
        for (lang, c), pct in list(zip(sorted_langs, lang_pcts, strict=True))[:5]
    )
    return WorldPassport(
        language_count=len(counts),
        non_english_pct=round((non_en / total) * 100, 1),
        top_languages=top_langs,
    )
