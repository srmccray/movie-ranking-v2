"""Pure section aggregators for M3, M4, M6, and M7 analytics dashboard insights."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence

from analytics.dashboard.models import (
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
from analytics.dimensions import (
    RUNTIME_BUCKETS,
    apportion_percentages,
    compute_movie_tag_counts,
    compute_tmdb_deltas,
    group_people_samples,
    movie_decade,
)


def compute_decades(
    scoped: Sequence[DashboardWatchSample],
) -> tuple[tuple[DecadeStat, ...], DecadeStat | None]:
    """Compute M3 dynamic release decade distribution and Golden Decade."""
    by_decade: dict[int, list[DashboardWatchSample]] = defaultdict(list)
    for s in scoped:
        dec = movie_decade(s.year)
        if dec is not None:
            by_decade[dec].append(s)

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
    deltas, mean_delta = compute_tmdb_deltas(scoped)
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

    total_cmp = len(deltas)
    higher_cnt = sum(1 for d, _, _ in deltas if d > 0.25)
    aligned_cnt = sum(1 for d, _, _ in deltas if abs(d) <= 0.25)
    lower_cnt = total_cmp - higher_cnt - aligned_cnt
    higher_pct, aligned_pct, lower_pct = apportion_percentages((higher_cnt, aligned_cnt, lower_cnt))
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
    leaders: list[AnchoredPersonStat] = []
    for name, items, avg in group_people_samples(samples, is_cast=is_cast)[:limit]:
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
    return tuple(leaders)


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
    fmt_groups: dict[str, list[float]] = defaultdict(list)
    for s in scoped:
        if s.watch_format:
            fmt_groups[s.watch_format].append(s.rating)
    sorted_fmts = sorted(fmt_groups.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    fmt_pcts = apportion_percentages([len(ratings) for _, ratings in sorted_fmts])
    formats = tuple(
        FormatBreakdownPoint(
            watch_format=fmt,
            watches=len(ratings),
            share_pct=pct,
            average_rating=round(sum(ratings) / len(ratings), 2),
        )
        for (fmt, ratings), pct in zip(sorted_fmts, fmt_pcts, strict=True)
    )

    rt_samples = [s for s in scoped if s.runtime_minutes is not None and s.runtime_minutes > 0]
    rt_matched = [
        [s.rating for s in rt_samples if lo <= (s.runtime_minutes or 0) <= hi]
        for _, lo, hi in RUNTIME_BUCKETS
    ]
    rt_pcts = apportion_percentages([len(m) for m in rt_matched])
    runtime_buckets = [
        RuntimeBucketPoint(
            label=label,
            watches=len(matched),
            share_pct=pct,
            average_rating=round(sum(matched) / len(matched), 2) if matched else 0.0,
        )
        for (label, _, _), matched, pct in zip(RUNTIME_BUCKETS, rt_matched, rt_pcts, strict=True)
    ]

    lang_groups: dict[str, list[float]] = defaultdict(list)
    for s in scoped:
        if s.original_language and s.original_language.strip():
            lang_groups[s.original_language.strip().lower()].append(s.rating)
    sorted_langs = sorted(lang_groups.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    lang_pcts = apportion_percentages([len(ratings) for _, ratings in sorted_langs])
    languages = tuple(
        LanguagePoint(
            language=lang,
            watches=len(ratings),
            share_pct=pct,
            average_rating=round(sum(ratings) / len(ratings), 2),
        )
        for (lang, ratings), pct in list(zip(sorted_langs, lang_pcts, strict=True))[:6]
    )

    top_tags = tuple(
        TagCountPoint(tag=t, watches=c) for t, c in compute_movie_tag_counts(scoped, limit=8)
    )
    return formats, tuple(runtime_buckets), languages, top_tags
