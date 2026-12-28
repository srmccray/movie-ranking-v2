"""Single owner-scoped SQL loader for AnalyticsWatchSample projections."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from analytics.dashboard_recommendations import AnalyticsWatchlistSample
from analytics.domain import AnalyticsWatchSample
from catalog.models import MovieModel
from core.owner import OwnerId
from core.time import normalize_utc
from library.models import LibraryEntryModel, WatchEventModel
from library.watchlist_models import WatchlistEntryModel


async def load_owner_watch_samples(
    session: AsyncSession, owner_id: OwnerId
) -> list[AnalyticsWatchSample]:
    """Load canonical AnalyticsWatchSample rows joined with MovieModel & LibraryEntryModel."""
    stmt = (
        select(
            MovieModel.id,
            MovieModel.title,
            MovieModel.year,
            MovieModel.poster_url,
            WatchEventModel.watched_at,
            WatchEventModel.rating,
            MovieModel.genre_ids,
            MovieModel.runtime_minutes,
            MovieModel.director,
            MovieModel.top_cast,
            MovieModel.vote_average,
            MovieModel.vote_count,
            MovieModel.original_language,
            WatchEventModel.watch_format,
            WatchEventModel.would_not_rewatch,
            LibraryEntryModel.is_favorite,
            LibraryEntryModel.tags,
            WatchEventModel.watched_with,
            MovieModel.budget,
            MovieModel.revenue,
            WatchEventModel.watch_platform,
            WatchEventModel.standout_aspects,
            WatchEventModel.has_exact_date,
        )
        .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .where(WatchEventModel.owner_id == owner_id.value)
    )
    rows = (await session.execute(stmt)).all()
    return [
        AnalyticsWatchSample(
            movie_id=str(r[0]),
            title=str(r[1]),
            year=int(r[2]) if r[2] is not None else None,
            poster_url=str(r[3]) if r[3] is not None else None,
            watched_at=r[4],
            rating=float(r[5]),
            genre_ids=tuple(int(g) for g in (r[6] or ())),
            runtime_minutes=int(r[7]) if r[7] is not None else None,
            director=str(r[8]) if r[8] is not None else None,
            top_cast=tuple(str(c) for c in (r[9] or ())),
            vote_average=float(r[10]) if r[10] is not None else None,
            vote_count=int(r[11]) if r[11] is not None else None,
            original_language=str(r[12]) if r[12] is not None else None,
            watch_format=str(r[13]) if r[13] is not None else None,
            would_not_rewatch=bool(r[14]),
            is_favorite=bool(r[15]),
            tags=tuple(str(t) for t in (r[16] or ())),
            watched_with=tuple(str(w) for w in (r[17] or ())),
            budget=int(r[18]) if r[18] is not None else None,
            revenue=int(r[19]) if r[19] is not None else None,
            watch_platform=str(r[20]) if r[20] is not None else None,
            standout_aspects=tuple(str(a) for a in (r[21] or ())),
            has_exact_date=bool(r[22]),
        )
        for r in rows
    ]


async def load_owner_watchlist_samples(
    session: AsyncSession, owner_id: OwnerId
) -> list[AnalyticsWatchlistSample]:
    """Load owner-scoped Watchlist recommendations joined with MovieModel & LibraryEntryModel."""
    stmt = (
        select(
            WatchlistEntryModel.id,
            MovieModel.id,
            MovieModel.title,
            MovieModel.year,
            MovieModel.poster_url,
            WatchlistEntryModel.recommended_at,
            WatchlistEntryModel.recommended_by,
            WatchlistEntryModel.tags,
            WatchlistEntryModel.notes,
            LibraryEntryModel.id,
            LibraryEntryModel.current_rating,
            LibraryEntryModel.watch_count,
            LibraryEntryModel.last_watched_at,
            LibraryEntryModel.is_favorite,
        )
        .join(MovieModel, MovieModel.id == WatchlistEntryModel.movie_id)
        .outerjoin(
            LibraryEntryModel,
            (LibraryEntryModel.movie_id == WatchlistEntryModel.movie_id)
            & (LibraryEntryModel.owner_id == owner_id.value),
        )
        .where(WatchlistEntryModel.owner_id == owner_id.value)
        .order_by(WatchlistEntryModel.recommended_at.desc(), WatchlistEntryModel.id.asc())
    )
    rows = (await session.execute(stmt)).all()
    return [
        AnalyticsWatchlistSample(
            watchlist_id=str(r[0]),
            movie_id=str(r[1]),
            title=str(r[2]),
            year=int(r[3]) if r[3] is not None else None,
            poster_url=str(r[4]) if r[4] is not None else None,
            recommended_date=normalize_utc(r[5]).date(),
            recommended_by=tuple(str(name) for name in (r[6] or ())),
            tags=tuple(str(t) for t in (r[7] or ())),
            notes=str(r[8]) if r[8] is not None else None,
            is_watched=r[9] is not None,
            current_rating=float(r[10]) if r[10] is not None else None,
            watch_count=int(r[11]) if r[11] is not None else 0,
            last_watched_date=normalize_utc(r[12]).date() if r[12] is not None else None,
            is_favorite=bool(r[13]) if r[13] is not None else False,
        )
        for r in rows
    ]
