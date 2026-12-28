"""Filtered watch-feed queries, overlays, and rewatch recommendation selection."""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

from sqlalchemy import exists, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from catalog.models import MovieModel
from catalog.ports import LibrarySearchOverlay
from core.owner import OwnerId
from library.domain import (
    aggregate_vocabulary,
    normalize_entry_tags,
    normalize_watched_with,
)
from library.models import LibraryEntryModel, WatchEventModel
from library.watchlist_models import WatchlistEntryModel

WatchSortMode = Literal["recent", "oldest", "rating", "title", "year"]
_RNG = random.SystemRandom()


@dataclass(frozen=True, slots=True)
class WatchFilterParams:
    """Optional owner-scoped filters for GET /api/v1/library/watches."""

    q: str | None = None
    rating: float | None = None
    min_rating: float | None = None
    genre_id: int | None = None
    rewatches_only: bool = False
    favorites_only: bool = False
    tag: str | None = None
    watched_with: str | None = None
    watch_format: str | None = None
    exclude_would_not_rewatch: bool = False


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


async def get_entry_by_id(
    session: AsyncSession,
    owner_id: OwnerId,
    entry_id: str,
) -> tuple[LibraryEntryModel, MovieModel] | None:
    """Fetch an owner-scoped LibraryEntryModel joined with MovieModel."""
    stmt = (
        select(LibraryEntryModel, MovieModel)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .options(selectinload(LibraryEntryModel.watches))
        .where(LibraryEntryModel.id == entry_id, LibraryEntryModel.owner_id == owner_id.value)
    )
    row = (await session.execute(stmt)).first()
    return (row[0], row[1]) if row else None


async def get_entry_by_movie_id(
    session: AsyncSession,
    owner_id: OwnerId,
    movie_id: str,
) -> LibraryEntryModel | None:
    """Fetch an owner-scoped LibraryEntryModel by movie_id."""
    stmt = (
        select(LibraryEntryModel)
        .options(selectinload(LibraryEntryModel.watches))
        .where(
            LibraryEntryModel.owner_id == owner_id.value,
            LibraryEntryModel.movie_id == movie_id,
        )
    )
    return await session.scalar(stmt)


async def get_entry_with_movie_by_movie_id(
    session: AsyncSession,
    owner_id: OwnerId,
    movie_id: str,
) -> tuple[LibraryEntryModel, MovieModel] | None:
    """Fetch an owner-scoped LibraryEntryModel + MovieModel pair by movie_id."""
    stmt = (
        select(LibraryEntryModel, MovieModel)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .options(selectinload(LibraryEntryModel.watches))
        .where(
            LibraryEntryModel.owner_id == owner_id.value,
            LibraryEntryModel.movie_id == movie_id,
        )
    )
    row = (await session.execute(stmt)).first()
    return (row[0], row[1]) if row else None


async def _resolve_json_filtered_watch_ids(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    active: WatchFilterParams,
) -> set[str] | None:
    """Run at most one lightweight owner scan when q, genre_id, tag, or watched_with is active."""
    q_norm = (active.q or "").strip().lower()
    tag_slug = normalize_entry_tags([active.tag])[0] if active.tag and active.tag.strip() else None
    companion_norm = (
        normalize_watched_with([active.watched_with])[0].lower()
        if active.watched_with and active.watched_with.strip()
        else None
    )
    if not q_norm and active.genre_id is None and tag_slug is None and companion_norm is None:
        return None

    stmt = (
        select(
            WatchEventModel.id,
            WatchEventModel.watched_with,
            LibraryEntryModel.tags,
            MovieModel.title,
            MovieModel.director,
            MovieModel.top_cast,
            MovieModel.genre_ids,
        )
        .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .where(WatchEventModel.owner_id == owner_id.value)
    )
    rows = (await session.execute(stmt)).all()
    matched: set[str] = set()
    for wid, ww, etags, title, director, top_cast, genre_ids in rows:
        genres = [int(g) for g in (genre_ids or [])]
        if active.genre_id is not None and active.genre_id not in genres:
            continue
        if q_norm:
            haystack = [title or "", director or "", *[str(c) for c in (top_cast or [])]]
            if not any(q_norm in part.lower() for part in haystack):
                continue
        if tag_slug is not None and tag_slug not in [str(t) for t in (etags or [])]:
            continue
        if companion_norm is not None and not any(
            str(c).lower() == companion_norm for c in (ww or [])
        ):
            continue
        matched.add(str(wid))
    return matched


async def query_watch_events(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    page: int,
    page_size: int,
    sort: WatchSortMode,
    filters: WatchFilterParams | None = None,
) -> tuple[list[tuple[WatchEventModel, LibraryEntryModel, MovieModel, int]], int]:
    """Return deterministically paginated and filtered per-watch feed tiles."""
    active = filters or WatchFilterParams()
    filtered_watch_ids = await _resolve_json_filtered_watch_ids(
        session, owner_id=owner_id, active=active
    )
    if filtered_watch_ids is not None and not filtered_watch_ids:
        return [], 0

    predicates = [WatchEventModel.owner_id == owner_id.value]
    if filtered_watch_ids is not None:
        predicates.append(WatchEventModel.id.in_(filtered_watch_ids))
    if active.rating is not None:
        predicates.append(WatchEventModel.rating == active.rating)
    if active.min_rating is not None:
        predicates.append(WatchEventModel.rating >= active.min_rating)
    if active.rewatches_only:
        predicates.append(LibraryEntryModel.watch_count > 1)
    if active.favorites_only:
        predicates.append(LibraryEntryModel.is_favorite.is_(True))
    if active.watch_format is not None:
        predicates.append(WatchEventModel.watch_format == active.watch_format)
    if active.exclude_would_not_rewatch:
        predicates.append(WatchEventModel.would_not_rewatch.is_(False))

    total = int(
        await session.scalar(
            select(func.count(WatchEventModel.id))
            .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
            .where(*predicates)
        )
        or 0
    )
    if total == 0:
        return [], 0

    order_cols = {
        "recent": (WatchEventModel.watched_at.desc(), WatchEventModel.id.desc()),
        "oldest": (WatchEventModel.watched_at.asc(), WatchEventModel.id.asc()),
        "rating": (
            WatchEventModel.rating.desc(),
            WatchEventModel.watched_at.desc(),
            WatchEventModel.id.desc(),
        ),
        "title": (
            MovieModel.title.asc(),
            WatchEventModel.watched_at.desc(),
            WatchEventModel.id.desc(),
        ),
        "year": (
            MovieModel.year.desc(),
            WatchEventModel.watched_at.desc(),
            WatchEventModel.id.desc(),
        ),
    }[sort]

    watch_num_sq = (
        select(
            WatchEventModel.id.label("wid"),
            func.row_number()
            .over(
                partition_by=WatchEventModel.library_entry_id,
                order_by=(WatchEventModel.watched_at.asc(), WatchEventModel.id.asc()),
            )
            .label("watch_num"),
        )
        .where(WatchEventModel.owner_id == owner_id.value)
        .subquery()
    )

    stmt = (
        select(WatchEventModel, LibraryEntryModel, MovieModel, watch_num_sq.c.watch_num)
        .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .join(watch_num_sq, watch_num_sq.c.wid == WatchEventModel.id)
        .where(*predicates)
        .order_by(*order_cols)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = (await session.execute(stmt)).all()
    return [(r[0], r[1], r[2], int(r[3])) for r in rows], total


async def pick_random_rewatch_candidate(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    min_rating: float = 4.0,
) -> tuple[LibraryEntryModel, MovieModel] | None:
    """Select a random qualifying high-rated library entry for the owner."""
    blocked_subq = exists(
        select(1).where(
            WatchEventModel.library_entry_id == LibraryEntryModel.id,
            WatchEventModel.would_not_rewatch.is_(True),
        )
    )
    eligible_ids = list(
        (
            await session.scalars(
                select(LibraryEntryModel.id).where(
                    LibraryEntryModel.owner_id == owner_id.value,
                    LibraryEntryModel.current_rating >= min_rating,
                    ~blocked_subq,
                )
            )
        ).all()
    )
    if not eligible_ids:
        return None
    chosen_id = _RNG.choice(eligible_ids)
    return await get_entry_by_id(session, owner_id, chosen_id)


async def query_owner_vocabulary(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
) -> tuple[
    tuple[tuple[str, int], ...],
    tuple[tuple[str, int], ...],
    tuple[tuple[str, int], ...],
    tuple[tuple[str, int], ...],
]:
    """Return pooled (tags, people) and watchlist-scoped (tags, recommenders)."""
    tag_rows = (
        await session.scalars(
            select(LibraryEntryModel.tags).where(LibraryEntryModel.owner_id == owner_id.value)
        )
    ).all()
    companion_rows = (
        await session.scalars(
            select(WatchEventModel.watched_with).where(WatchEventModel.owner_id == owner_id.value)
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
    lib_comps = [list(r or ()) for r in companion_rows]
    wl_tags = [list(r[0] or ()) for r in wl_rows]
    wl_recs = [list(r[1] or ()) for r in wl_rows]
    pooled_tags, pooled_people = aggregate_vocabulary([*lib_tags, *wl_tags], [*lib_comps, *wl_recs])
    scoped_wl_tags, scoped_wl_recs = aggregate_vocabulary(wl_tags, wl_recs)
    return pooled_tags, pooled_people, scoped_wl_tags, scoped_wl_recs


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
