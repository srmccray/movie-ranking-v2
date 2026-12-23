"""Pure section aggregators for M3, M4, M6, and M7 analytics dashboard insights."""

from __future__ import annotations

from collections import Counter, defaultdict
from collections.abc import Sequence

from analytics.dashboard_models import (
    AnchoredMovieStat,
    AnchoredPersonStat,
    CalibrationHighlight,
    CriticCalibration,
    DashboardWatchSample,
    DecadeStat,
    FormatBreakdownPoint,
    LanguagePoint,
    RuntimeBucketPoint,
    TagCountPoint,
)

_RUNTIME_BUCKETS = (
    ("<90m", 0, 89),
    ("90-119m", 90, 119),
    ("120-149m", 120, 149),
    ("150m+", 150, 10_000),
)


def compute_decades(
    scoped: Sequence[DashboardWatchSample],
) -> tuple[tuple[DecadeStat, ...], DecadeStat | None]:
    """Compute M3 dynamic release decade distribution and Golden Decade."""
    by_decade: dict[int, list[DashboardWatchSample]] = defaultdict(list)
    for s in scoped:
        if s.year is not None and s.year >= 1880:
            by_decade[(s.year // 10) * 10].append(s)

    stats = [
        DecadeStat(
            decade=dec,
            label=f"{dec}s",
            watches=len(items),
            unique_movies=len({i.movie_id for i in items}),
            average_rating=round(sum(i.rating for i in items) / len(items), 2),
        )
        for dec, items in sorted(by_decade.items())
    ]
    if not stats:
        return (), None
    golden = max(stats, key=lambda d: (d.average_rating, d.watches, d.decade))
    return tuple(stats), golden


def compute_calibration(scoped: Sequence[DashboardWatchSample]) -> CriticCalibration:
    """Compute M4 user rating vs TMDB vote_average/2 calibration and callouts."""
    deltas: list[tuple[float, DashboardWatchSample, float]] = []
    for s in scoped:
        if s.vote_average is not None and s.vote_average > 0:
            tmdb_five = round(s.vote_average / 2.0, 2)
            delta = round(s.rating - tmdb_five, 2)
            deltas.append((delta, s, tmdb_five))
    if not deltas:
        return CriticCalibration(
            mean_delta=None,
            compared_count=0,
            higher_pct=0.0,
            aligned_pct=0.0,
            lower_pct=0.0,
            underrated_gem=None,
            hot_take=None,
            consensus_favorite=None,
        )

    mean_delta = round(sum(d for d, _, _ in deltas) / len(deltas), 2)
    total_cmp = len(deltas)
    higher_cnt = sum(1 for d, _, _ in deltas if d > 0.25)
    aligned_cnt = sum(1 for d, _, _ in deltas if abs(d) <= 0.25)
    higher_pct = round((higher_cnt / total_cmp) * 100, 1)
    aligned_pct = round((aligned_cnt / total_cmp) * 100, 1)
    lower_pct = round(max(0.0, 100.0 - higher_pct - aligned_pct), 1)
    pos = [item for item in deltas if item[0] > 0]
    neg = [item for item in deltas if item[0] < 0]
    consensus_pool = [item for item in deltas if abs(item[0]) <= 0.5]

    gem = None
    if pos:
        d, s, tmdb_five = max(pos, key=lambda x: (x[0], x[1].rating, x[1].watched_at))
        gem = CalibrationHighlight(
            movie_id=s.movie_id,
            title=s.title,
            year=s.year,
            poster_url=s.poster_url,
            user_rating=s.rating,
            tmdb_five_star=tmdb_five,
            delta=d,
        )

    hot = None
    if neg:
        d, s, tmdb_five = min(neg, key=lambda x: (x[0], -x[1].rating, x[1].watched_at))
        hot = CalibrationHighlight(
            movie_id=s.movie_id,
            title=s.title,
            year=s.year,
            poster_url=s.poster_url,
            user_rating=s.rating,
            tmdb_five_star=tmdb_five,
            delta=d,
        )
    consensus = None
    if consensus_pool:
        d, s, tmdb_five = max(
            consensus_pool,
            key=lambda x: (x[1].rating, -abs(x[0]), x[1].watched_at),
        )
        consensus = CalibrationHighlight(
            movie_id=s.movie_id,
            title=s.title,
            year=s.year,
            poster_url=s.poster_url,
            user_rating=s.rating,
            tmdb_five_star=tmdb_five,
            delta=d,
        )

    return CriticCalibration(
        mean_delta=mean_delta,
        compared_count=len(deltas),
        higher_pct=higher_pct,
        aligned_pct=aligned_pct,
        lower_pct=lower_pct,
        underrated_gem=gem,
        hot_take=hot,
        consensus_favorite=consensus,
    )


def compute_people_leaders(
    samples: Sequence[DashboardWatchSample], *, is_cast: bool, limit: int = 5
) -> tuple[AnchoredPersonStat, ...]:
    """Compute M6 poster-anchored top directors or cast members."""
    grouped: dict[str, list[DashboardWatchSample]] = defaultdict(list)
    for s in samples:
        names = s.top_cast if is_cast else ((s.director,) if s.director else ())
        for raw_name in names:
            clean = raw_name.strip()
            if clean:
                grouped[clean].append(s)

    leaders: list[AnchoredPersonStat] = []
    for name, items in grouped.items():
        avg = round(sum(i.rating for i in items) / len(items), 2)
        anchor = max(items, key=lambda i: (bool(i.poster_url), i.rating, i.watched_at))
        leaders.append(
            AnchoredPersonStat(
                name=name,
                watches=len(items),
                average_rating=avg,
                anchor_movie_id=anchor.movie_id,
                anchor_title=anchor.title,
                anchor_poster_url=anchor.poster_url,
            )
        )
    leaders.sort(key=lambda p: (-p.watches, -p.average_rating, p.name))
    return tuple(leaders[:limit])


def compute_rewatched_movies(
    scoped: Sequence[DashboardWatchSample], *, limit: int = 5
) -> tuple[AnchoredMovieStat, ...]:
    """Compute M6 most-rewatched films with >=2 watches in scope."""
    by_movie: dict[str, list[DashboardWatchSample]] = defaultdict(list)
    for s in scoped:
        by_movie[s.movie_id].append(s)
    rewatched = [
        AnchoredMovieStat(
            movie_id=mid,
            title=items[0].title,
            year=items[0].year,
            poster_url=next((i.poster_url for i in items if i.poster_url), None),
            watches=len(items),
            average_rating=round(sum(i.rating for i in items) / len(items), 2),
        )
        for mid, items in by_movie.items()
        if len(items) >= 2
    ]
    rewatched.sort(key=lambda m: (-m.watches, -m.average_rating, m.title))
    return tuple(rewatched[:limit])


def compute_formats_and_buckets(
    scoped: Sequence[DashboardWatchSample],
) -> tuple[
    tuple[FormatBreakdownPoint, ...],
    tuple[RuntimeBucketPoint, ...],
    tuple[LanguagePoint, ...],
    tuple[TagCountPoint, ...],
]:
    """Compute M7 venue format, runtime sweet-spot, world cinema language, and tag stats."""
    fmt_groups: dict[str, list[int]] = defaultdict(list)
    for s in scoped:
        if s.watch_format:
            fmt_groups[s.watch_format].append(s.rating)
    fmt_total = sum(len(v) for v in fmt_groups.values()) or 1
    formats = tuple(
        FormatBreakdownPoint(
            watch_format=fmt,
            watches=len(ratings),
            share_pct=round((len(ratings) / fmt_total) * 100, 1),
            average_rating=round(sum(ratings) / len(ratings), 2),
        )
        for fmt, ratings in sorted(fmt_groups.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    )

    rt_samples = [s for s in scoped if s.runtime_minutes is not None and s.runtime_minutes > 0]
    rt_total = len(rt_samples) or 1
    runtime_buckets: list[RuntimeBucketPoint] = []
    for label, lo, hi in _RUNTIME_BUCKETS:
        matched = [s.rating for s in rt_samples if lo <= (s.runtime_minutes or 0) <= hi]
        runtime_buckets.append(
            RuntimeBucketPoint(
                label=label,
                watches=len(matched),
                share_pct=round((len(matched) / rt_total) * 100, 1) if rt_samples else 0.0,
                average_rating=round(sum(matched) / len(matched), 2) if matched else 0.0,
            )
        )

    lang_groups: dict[str, list[int]] = defaultdict(list)
    for s in scoped:
        if s.original_language and s.original_language.strip():
            lang_groups[s.original_language.strip().lower()].append(s.rating)
    lang_total = sum(len(v) for v in lang_groups.values()) or 1
    languages = tuple(
        LanguagePoint(
            language=lang,
            watches=len(ratings),
            share_pct=round((len(ratings) / lang_total) * 100, 1),
            average_rating=round(sum(ratings) / len(ratings), 2),
        )
        for lang, ratings in sorted(lang_groups.items(), key=lambda kv: (-len(kv[1]), kv[0]))[:6]
    )

    seen_movie_tags: set[str] = set()
    tag_counts: Counter[str] = Counter()
    for s in scoped:
        if s.movie_id in seen_movie_tags:
            continue
        seen_movie_tags.add(s.movie_id)
        for t in s.tags:
            if t:
                tag_counts[t] += 1
    top_tags = tuple(
        TagCountPoint(tag=t, watches=c)
        for t, c in sorted(tag_counts.items(), key=lambda kv: (-kv[1], kv[0]))[:8]
    )
    return formats, tuple(runtime_buckets), languages, top_tags
