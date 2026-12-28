"""Owner-scoped vocabulary, overlay, and recommender-map queries."""

from __future__ import annotations

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import MovieModel
from catalog.ports import LibrarySearchOverlay
from core.owner import OwnerId
from library.domain import aggregate_platforms, aggregate_vocabulary
from library.models import LibraryEntryModel, WatchEventModel
from library.watchlist_models import WatchlistEntryModel


async def lookup_library_overlays_by_tmdb(
    session: AsyncSession,
    owner_id: OwnerId,
    tmdb_ids: Sequence[int],
) -> dict[int, LibrarySearchOverlay]:
    """Return owner library and watchlist summary overlays keyed by TMDB ID."""
    if not tmdb_ids:
        return {}
    id_list = list(tmdb_ids)
    lib_stmt = (
        select(
            MovieModel.tmdb_id,
            LibraryEntryModel.id,
            LibraryEntryModel.current_rating,
            LibraryEntryModel.watch_count,
        )
        .join(LibraryEntryModel, LibraryEntryModel.movie_id == MovieModel.id)
        .where(
            LibraryEntryModel.owner_id == owner_id.value,
            MovieModel.tmdb_id.in_(id_list),
        )
    )
    wl_stmt = (
        select(MovieModel.tmdb_id, WatchlistEntryModel.id)
        .join(WatchlistEntryModel, WatchlistEntryModel.movie_id == MovieModel.id)
        .where(
            WatchlistEntryModel.owner_id == owner_id.value,
            MovieModel.tmdb_id.in_(id_list),
        )
    )
    lib_rows = (await session.execute(lib_stmt)).all()
    wl_rows = (await session.execute(wl_stmt)).all()

    overlays: dict[int, LibrarySearchOverlay] = {}
    for tmdb_id, entry_id, rating, watch_count in lib_rows:
        overlays[int(tmdb_id)] = LibrarySearchOverlay(
            entry_id=str(entry_id),
            current_rating=float(rating),
            watch_count=int(watch_count),
        )
    for tmdb_id, watchlist_id in wl_rows:
        tid = int(tmdb_id)
        prev = overlays.get(tid)
        if prev is not None:
            overlays[tid] = LibrarySearchOverlay(
                entry_id=prev.entry_id,
                current_rating=prev.current_rating,
                watch_count=prev.watch_count,
                watchlist_id=str(watchlist_id),
                on_watchlist=True,
            )
        else:
            overlays[tid] = LibrarySearchOverlay(
                watchlist_id=str(watchlist_id),
                on_watchlist=True,
            )
    return overlays


async def query_owner_vocabulary(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
) -> tuple[
    tuple[tuple[str, int], ...],
    tuple[tuple[str, int], ...],
    tuple[tuple[str, int], ...],
    tuple[tuple[str, int], ...],
    tuple[tuple[str, int], ...],
]:
    """Return pooled (tags, people), watchlist (tags, recommenders), and watch platforms."""
    tag_rows = (
        await session.scalars(
            select(LibraryEntryModel.tags).where(LibraryEntryModel.owner_id == owner_id.value)
        )
    ).all()
    watch_rows = (
        await session.execute(
            select(WatchEventModel.watched_with, WatchEventModel.watch_platform).where(
                WatchEventModel.owner_id == owner_id.value
            )
        )
    ).all()
    wl_rows = (
        await session.execute(
            select(WatchlistEntryModel.tags, WatchlistEntryModel.recommended_by).where(
                WatchlistEntryModel.owner_id == owner_id.value
            )
        )
    ).all()
    lib_tags = [list(r or ()) for r in tag_rows]
    lib_comps = [list(r[0] or ()) for r in watch_rows]
    platform_rows = [r[1] for r in watch_rows]
    wl_tags = [list(r[0] or ()) for r in wl_rows]
    wl_recs = [list(r[1] or ()) for r in wl_rows]
    pooled_tags, pooled_people = aggregate_vocabulary([*lib_tags, *wl_tags], [*lib_comps, *wl_recs])
    scoped_wl_tags, scoped_wl_recs = aggregate_vocabulary(wl_tags, wl_recs)
    platforms = aggregate_platforms(platform_rows)
    return pooled_tags, pooled_people, scoped_wl_tags, scoped_wl_recs, platforms


async def query_recommended_by_map(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    movie_ids: Sequence[str],
) -> dict[str, list[str]]:
    """Batch-fetch recommended_by lists keyed by movie_id for an owner."""
    unique_ids = list(dict.fromkeys(mid for mid in movie_ids if mid))
    if not unique_ids:
        return {}
    rows = (
        await session.execute(
            select(WatchlistEntryModel.movie_id, WatchlistEntryModel.recommended_by).where(
                WatchlistEntryModel.owner_id == owner_id.value,
                WatchlistEntryModel.movie_id.in_(unique_ids),
            )
        )
    ).all()
    return {str(mid): list(recs or ()) for mid, recs in rows}
