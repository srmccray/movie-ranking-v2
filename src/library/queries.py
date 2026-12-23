"""Filtered watch-feed queries and rewatch recommendation selection."""

from __future__ import annotations

import random
from dataclasses import dataclass
from typing import Literal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from catalog.models import MovieModel
from core.owner import OwnerId
from library.domain import (
    aggregate_vocabulary,
    normalize_entry_tags,
    normalize_utc,
    normalize_watched_with,
)
from library.models import LibraryEntryModel, WatchEventModel

WatchSortMode = Literal["recent", "oldest", "rating", "title", "year"]
_RNG = random.SystemRandom()


@dataclass(frozen=True, slots=True)
class WatchFilterParams:
    """Optional owner-scoped filters for GET /api/v1/library/watches."""

    q: str | None = None
    rating: int | None = None
    min_rating: int | None = None
    genre_id: int | None = None
    rewatches_only: bool = False
    favorites_only: bool = False
    tag: str | None = None
    watched_with: str | None = None
    watch_format: str | None = None
    exclude_would_not_rewatch: bool = False


async def _resolve_matching_movie_ids(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    q: str | None,
    genre_id: int | None,
) -> set[str] | None:
    """Return matching movie IDs when q or genre_id is active, or None if unfiltered."""
    q_norm = (q or "").strip().lower()
    if not q_norm and genre_id is None:
        return None

    stmt = (
        select(
            MovieModel.id,
            MovieModel.title,
            MovieModel.director,
            MovieModel.top_cast,
            MovieModel.genre_ids,
        )
        .join(LibraryEntryModel, LibraryEntryModel.movie_id == MovieModel.id)
        .where(LibraryEntryModel.owner_id == owner_id.value)
    )
    rows = (await session.execute(stmt)).all()
    matched: set[str] = set()
    for movie_id, title, director, top_cast, genre_ids in rows:
        genres = [int(g) for g in (genre_ids or [])]
        if genre_id is not None and genre_id not in genres:
            continue
        if q_norm:
            haystack = [title or "", director or "", *[str(c) for c in (top_cast or [])]]
            if not any(q_norm in part.lower() for part in haystack):
                continue
        matched.add(str(movie_id))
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
    movie_ids = await _resolve_matching_movie_ids(
        session, owner_id=owner_id, q=active.q, genre_id=active.genre_id
    )
    if movie_ids is not None and not movie_ids:
        return [], 0

    predicates = [WatchEventModel.owner_id == owner_id.value]
    if movie_ids is not None:
        predicates.append(LibraryEntryModel.movie_id.in_(movie_ids))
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

    tag_slug = normalize_entry_tags([active.tag])[0] if active.tag and active.tag.strip() else None
    if tag_slug is not None:
        entry_rows = (
            await session.execute(
                select(LibraryEntryModel.id, LibraryEntryModel.tags).where(
                    LibraryEntryModel.owner_id == owner_id.value
                )
            )
        ).all()
        matching_entry_ids = [
            str(eid) for eid, etags in entry_rows if tag_slug in [str(t) for t in (etags or [])]
        ]
        if not matching_entry_ids:
            return [], 0
        predicates.append(LibraryEntryModel.id.in_(matching_entry_ids))

    companion_norm = (
        normalize_watched_with([active.watched_with])[0].lower()
        if active.watched_with and active.watched_with.strip()
        else None
    )
    if companion_norm is not None:
        companion_rows = (
            await session.execute(
                select(WatchEventModel.id, WatchEventModel.watched_with).where(
                    WatchEventModel.owner_id == owner_id.value
                )
            )
        ).all()
        matching_watch_ids = [
            str(wid)
            for wid, ww in companion_rows
            if any(str(c).lower() == companion_norm for c in (ww or []))
        ]
        if not matching_watch_ids:
            return [], 0
        predicates.append(WatchEventModel.id.in_(matching_watch_ids))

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

    stmt = (
        select(WatchEventModel, LibraryEntryModel, MovieModel)
        .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .options(selectinload(LibraryEntryModel.watches))
        .where(*predicates)
        .order_by(*order_cols)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = (await session.execute(stmt)).all()
    result: list[tuple[WatchEventModel, LibraryEntryModel, MovieModel, int]] = []
    for watch_model, entry_model, movie_model in rows:
        chronological = sorted(
            entry_model.watches,
            key=lambda w: (normalize_utc(w.watched_at), w.id),
        )
        watch_num = 1 + next(
            (idx for idx, w in enumerate(chronological) if w.id == watch_model.id),
            0,
        )
        result.append((watch_model, entry_model, movie_model, watch_num))
    return result, total


async def pick_random_rewatch_candidate(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    min_rating: int = 4,
) -> tuple[LibraryEntryModel, MovieModel] | None:
    """Select a random qualifying high-rated library entry for the owner."""
    stmt = (
        select(LibraryEntryModel, MovieModel)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .options(selectinload(LibraryEntryModel.watches))
        .where(
            LibraryEntryModel.owner_id == owner_id.value,
            LibraryEntryModel.current_rating >= min_rating,
        )
    )
    rows = (await session.execute(stmt)).all()
    eligible = [
        (entry, movie)
        for entry, movie in rows
        if not any(bool(w.would_not_rewatch) for w in entry.watches)
    ]
    if not eligible:
        return None
    picked = _RNG.choice(eligible)
    return picked[0], picked[1]


async def query_owner_vocabulary(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
) -> tuple[tuple[tuple[str, int], ...], tuple[tuple[str, int], ...]]:
    """Return owner-scoped tag and watched_with companion frequencies."""
    tag_rows = (
        await session.scalars(
            select(LibraryEntryModel.tags).where(LibraryEntryModel.owner_id == owner_id.value)
        )
    ).all()
    companion_rows = (
        await session.scalars(
            select(WatchEventModel.watched_with).where(
                WatchEventModel.owner_id == owner_id.value
            )
        )
    ).all()
    return aggregate_vocabulary(
        [list(r or ()) for r in tag_rows],
        [list(r or ()) for r in companion_rows],
    )
