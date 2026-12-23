"""Pure poster curation helpers for Year-in-Review Wrapped chapters (ADR-0007)."""

from __future__ import annotations

from collections.abc import Sequence

from analytics.domain import GenreStat
from analytics.wrapped_models import (
    PosterSample,
    WatchBookend,
    WrappedGenreStat,
    WrappedWatchSample,
)


def _to_bookend(sample: WrappedWatchSample) -> WatchBookend:
    return WatchBookend(
        movie_id=sample.movie_id,
        title=sample.title,
        year=sample.year,
        poster_url=sample.poster_url,
        watched_date=sample.watched_date,
        rating=sample.rating,
    )


def select_bookends(
    scoped: Sequence[WrappedWatchSample],
) -> tuple[WatchBookend | None, WatchBookend | None]:
    """Select deterministic earliest and latest watch bookends for Slide 1."""
    if not scoped:
        return None, None
    first = min(scoped, key=lambda s: (s.watched_at, s.movie_id))
    latest = max(scoped, key=lambda s: (s.watched_at, s.movie_id))
    return _to_bookend(first), _to_bookend(latest)


def _ranked_unique_movies(scoped: Sequence[WrappedWatchSample]) -> list[WrappedWatchSample]:
    best_by_movie: dict[str, WrappedWatchSample] = {}
    for s in scoped:
        prev = best_by_movie.get(s.movie_id)
        if prev is None or (s.rating, s.watched_at) > (prev.rating, prev.watched_at):
            best_by_movie[s.movie_id] = s
    return sorted(
        best_by_movie.values(),
        key=lambda s: (
            -int(bool(s.poster_url)),
            -int(s.is_favorite),
            -s.rating,
            -s.watched_date.toordinal(),
            s.title,
        ),
    )


def select_opening_posters(
    scoped: Sequence[WrappedWatchSample], *, limit: int = 8
) -> tuple[PosterSample, ...]:
    """Select up to `limit` distinct watched film posters for the Opening mosaic."""
    ranked = _ranked_unique_movies(scoped)[:limit]
    return tuple(
        PosterSample(movie_id=s.movie_id, title=s.title, poster_url=s.poster_url)
        for s in ranked
    )


def select_person_sample_movies(
    samples: Sequence[WrappedWatchSample], *, limit: int = 3
) -> tuple[PosterSample, ...]:
    """Select up to `limit` distinct top-rated watched film posters for a person."""
    ranked = _ranked_unique_movies(samples)[:limit]
    return tuple(
        PosterSample(movie_id=s.movie_id, title=s.title, poster_url=s.poster_url)
        for s in ranked
    )


def curate_genre_posters(
    scoped: Sequence[WrappedWatchSample],
    genres: Sequence[GenreStat],
    *,
    triptych_limit: int = 3,
) -> tuple[tuple[WrappedGenreStat, ...], tuple[PosterSample, ...]]:
    """Curate #1 genre triptych and greedily deduplicated representative films per genre."""
    if not genres:
        return (), ()
    ranked_movies = _ranked_unique_movies(scoped)

    top_gid = genres[0].genre_id
    top_posters = tuple(
        PosterSample(movie_id=s.movie_id, title=s.title, poster_url=s.poster_url)
        for s in ranked_movies
        if top_gid in s.genre_ids
    )[:triptych_limit]

    claimed: set[str] = set()
    enriched: list[WrappedGenreStat] = []
    for g in genres:
        candidates = [s for s in ranked_movies if g.genre_id in s.genre_ids]
        pick = next((s for s in candidates if s.movie_id not in claimed), None)
        if pick is None and candidates:
            pick = candidates[0]
        if pick is not None:
            claimed.add(pick.movie_id)
        enriched.append(
            WrappedGenreStat(
                genre_id=g.genre_id,
                genre_name=g.genre_name,
                watch_count=g.watch_count,
                average_rating=g.average_rating,
                representative_title=pick.title if pick else None,
                representative_poster_url=pick.poster_url if pick else None,
            )
        )
    return tuple(enriched), top_posters
