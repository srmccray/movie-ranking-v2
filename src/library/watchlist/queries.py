"""Filtered Watchlist queries, random unwatched picker, and detail provenance."""

from __future__ import annotations

import random
from dataclasses import dataclass
from typing import Literal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from catalog.models import MovieModel
from core.owner import OwnerId
from library.watches.domain import normalize_entry_tags, normalize_watched_with
from library.watches.models import LibraryEntryModel
from library.watchlist.models import WatchlistEntryModel

WatchlistStatusFilter = Literal["unwatched", "watched", "all"]
WatchlistSortMode = Literal["recent", "oldest", "tmdb_rating", "runtime", "title", "year"]
_RNG = random.SystemRandom()


@dataclass(frozen=True, slots=True)
class WatchlistFilterParams:
    """Optional owner-scoped filters for GET /api/v1/library/watchlist."""

    status: WatchlistStatusFilter = "unwatched"
    q: str | None = None
    genre_id: int | None = None
    tag: str | None = None
    recommended_by: str | None = None


async def _resolve_matching_watchlist_ids(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    filters: WatchlistFilterParams,
) -> set[str] | None:
    """Resolve Watchlist IDs matching q, genre_id, tag, or recommended_by."""
    q_norm = (filters.q or "").strip().lower()
    tag_slug = (
        normalize_entry_tags([filters.tag])[0] if filters.tag and filters.tag.strip() else None
    )
    rec_norm = (
        normalize_watched_with([filters.recommended_by])[0].lower()
        if filters.recommended_by and filters.recommended_by.strip()
        else None
    )
    if not q_norm and filters.genre_id is None and tag_slug is None and rec_norm is None:
        return None

    stmt = (
        select(
            WatchlistEntryModel.id,
            WatchlistEntryModel.recommended_by,
            WatchlistEntryModel.tags,
            WatchlistEntryModel.notes,
            MovieModel.title,
            MovieModel.director,
            MovieModel.top_cast,
            MovieModel.genre_ids,
        )
        .join(MovieModel, MovieModel.id == WatchlistEntryModel.movie_id)
        .where(WatchlistEntryModel.owner_id == owner_id.value)
    )
    rows = (await session.execute(stmt)).all()
    matched: set[str] = set()
    for wid, rec_by, wtags, notes, title, director, top_cast, genre_ids in rows:
        genres = [int(g) for g in (genre_ids or [])]
        if filters.genre_id is not None and filters.genre_id not in genres:
            continue
        if q_norm:
            haystack = [
                title or "",
                director or "",
                notes or "",
                *[str(c) for c in (top_cast or [])],
                *[str(r) for r in (rec_by or [])],
            ]
            if not any(q_norm in part.lower() for part in haystack):
                continue
        if tag_slug is not None and tag_slug not in [str(t) for t in (wtags or [])]:
            continue
        if rec_norm is not None and not any(str(r).lower() == rec_norm for r in (rec_by or [])):
            continue
        matched.add(str(wid))
    return matched


async def query_watchlist_entries(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    page: int,
    page_size: int,
    sort: WatchlistSortMode,
    filters: WatchlistFilterParams | None = None,
) -> tuple[
    list[tuple[WatchlistEntryModel, MovieModel, LibraryEntryModel | None]],
    int,
    int,
    int,
]:
    """Return paginated Watchlist rows plus (total, unwatched_total, watched_total)."""
    active = filters or WatchlistFilterParams()
    filtered_ids = await _resolve_matching_watchlist_ids(session, owner_id=owner_id, filters=active)
    if filtered_ids is not None and not filtered_ids:
        return [], 0, 0, 0

    base_predicates = [WatchlistEntryModel.owner_id == owner_id.value]
    if filtered_ids is not None:
        base_predicates.append(WatchlistEntryModel.id.in_(filtered_ids))

    lib_join_cond = (LibraryEntryModel.movie_id == WatchlistEntryModel.movie_id) & (
        LibraryEntryModel.owner_id == owner_id.value
    )

    unwatched_total = int(
        await session.scalar(
            select(func.count(WatchlistEntryModel.id))
            .outerjoin(LibraryEntryModel, lib_join_cond)
            .where(*base_predicates, LibraryEntryModel.id.is_(None))
        )
        or 0
    )
    watched_total = int(
        await session.scalar(
            select(func.count(WatchlistEntryModel.id))
            .outerjoin(LibraryEntryModel, lib_join_cond)
            .where(*base_predicates, LibraryEntryModel.id.is_not(None))
        )
        or 0
    )

    predicates = list(base_predicates)
    if active.status == "unwatched":
        predicates.append(LibraryEntryModel.id.is_(None))
        total = unwatched_total
    elif active.status == "watched":
        predicates.append(LibraryEntryModel.id.is_not(None))
        total = watched_total
    else:
        total = unwatched_total + watched_total

    if total == 0:
        return [], 0, unwatched_total, watched_total

    order_cols = {
        "recent": (
            WatchlistEntryModel.recommended_at.desc(),
            WatchlistEntryModel.id.desc(),
        ),
        "oldest": (
            WatchlistEntryModel.recommended_at.asc(),
            WatchlistEntryModel.id.asc(),
        ),
        "tmdb_rating": (
            MovieModel.vote_average.is_(None).asc(),
            MovieModel.vote_average.desc(),
            WatchlistEntryModel.recommended_at.desc(),
            WatchlistEntryModel.id.desc(),
        ),
        "runtime": (
            MovieModel.runtime_minutes.is_(None).asc(),
            MovieModel.runtime_minutes.asc(),
            WatchlistEntryModel.recommended_at.desc(),
            WatchlistEntryModel.id.desc(),
        ),
        "title": (
            MovieModel.title.asc(),
            WatchlistEntryModel.recommended_at.desc(),
            WatchlistEntryModel.id.desc(),
        ),
        "year": (
            MovieModel.year.is_(None).asc(),
            MovieModel.year.desc(),
            WatchlistEntryModel.recommended_at.desc(),
            WatchlistEntryModel.id.desc(),
        ),
    }[sort]

    stmt = (
        select(WatchlistEntryModel, MovieModel, LibraryEntryModel)
        .join(MovieModel, MovieModel.id == WatchlistEntryModel.movie_id)
        .outerjoin(LibraryEntryModel, lib_join_cond)
        .where(*predicates)
        .order_by(*order_cols)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = (await session.execute(stmt)).all()
    return [(r[0], r[1], r[2]) for r in rows], total, unwatched_total, watched_total


async def pick_random_watchlist_candidate(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    q: str | None = None,
    genre_id: int | None = None,
    tag: str | None = None,
    recommended_by: str | None = None,
) -> tuple[WatchlistEntryModel, MovieModel] | None:
    """Select a random unwatched Watchlist recommendation matching active filters."""
    filters = WatchlistFilterParams(
        status="unwatched",
        q=q,
        genre_id=genre_id,
        tag=tag,
        recommended_by=recommended_by,
    )
    filtered_ids = await _resolve_matching_watchlist_ids(
        session, owner_id=owner_id, filters=filters
    )
    if filtered_ids is not None and not filtered_ids:
        return None

    predicates = [
        WatchlistEntryModel.owner_id == owner_id.value,
        LibraryEntryModel.id.is_(None),
    ]
    if filtered_ids is not None:
        predicates.append(WatchlistEntryModel.id.in_(filtered_ids))

    lib_join_cond = (LibraryEntryModel.movie_id == WatchlistEntryModel.movie_id) & (
        LibraryEntryModel.owner_id == owner_id.value
    )
    eligible_ids = list(
        (
            await session.scalars(
                select(WatchlistEntryModel.id)
                .outerjoin(LibraryEntryModel, lib_join_cond)
                .where(*predicates)
            )
        ).all()
    )
    if not eligible_ids:
        return None

    chosen_id = _RNG.choice(eligible_ids)
    row = (
        await session.execute(
            select(WatchlistEntryModel, MovieModel)
            .join(MovieModel, MovieModel.id == WatchlistEntryModel.movie_id)
            .where(
                WatchlistEntryModel.id == chosen_id,
                WatchlistEntryModel.owner_id == owner_id.value,
            )
        )
    ).first()
    return (row[0], row[1]) if row else None


async def get_movie_detail_with_provenance(
    session: AsyncSession,
    owner_id: OwnerId,
    movie_id: str,
) -> tuple[MovieModel, LibraryEntryModel | None, WatchlistEntryModel | None] | None:
    """Fetch MovieModel + optional LibraryEntryModel + optional WatchlistEntryModel."""
    movie = await session.scalar(select(MovieModel).where(MovieModel.id == movie_id))
    if movie is None:
        return None

    lib_entry = await session.scalar(
        select(LibraryEntryModel)
        .options(selectinload(LibraryEntryModel.watches))
        .where(
            LibraryEntryModel.owner_id == owner_id.value,
            LibraryEntryModel.movie_id == movie_id,
        )
    )
    wl_entry = await session.scalar(
        select(WatchlistEntryModel).where(
            WatchlistEntryModel.owner_id == owner_id.value,
            WatchlistEntryModel.movie_id == movie_id,
        )
    )
    if lib_entry is None and wl_entry is None:
        return None
    return movie, lib_entry, wl_entry
