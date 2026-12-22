"""Repository layer mapping LibraryEntryAggregate to SQLAlchemy models."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Literal, cast

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from catalog.models import MovieModel
from core.owner import OwnerId
from library.domain import (
    LibraryEntryAggregate,
    WatchRecord,
    WatchSource,
    normalize_entry_tags,
    normalize_watch_format,
    normalize_watch_notes,
    normalize_watched_with,
)
from library.models import LibraryEntryModel, WatchEventModel
from library.queries import WatchFilterParams, WatchSortMode, query_watch_events

SortMode = Literal["recent", "rating", "title"]


def _to_aggregate(model: LibraryEntryModel) -> LibraryEntryAggregate:
    watches = tuple(
        WatchRecord(
            id=w.id,
            watched_at=w.watched_at,
            rating=w.rating,
            source=cast(WatchSource, w.source),
            external_key=w.external_key,
            notes=w.notes,
            would_not_rewatch=bool(w.would_not_rewatch),
            watch_format=normalize_watch_format(w.watch_format),
            watched_with=normalize_watched_with(w.watched_with),
        )
        for w in model.watches
    )
    return LibraryEntryAggregate(
        id=model.id,
        owner_id=OwnerId(model.owner_id),
        movie_id=model.movie_id,
        watches=watches,
        is_favorite=bool(model.is_favorite),
        tags=tuple(model.tags or ()),
    )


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


async def add_watch_to_library(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    movie: MovieModel,
    rating: int,
    watched_at: datetime,
    source: WatchSource = "manual",
    external_key: str | None = None,
    notes: str | None = None,
    would_not_rewatch: bool = False,
    watch_format: str | None = None,
    watched_with: list[str] | None = None,
    is_favorite: bool | None = None,
    tags: list[str] | None = None,
) -> LibraryEntryModel:
    """Create a LibraryEntryModel or append a rewatch WatchEventModel."""
    now = datetime.now(UTC)
    existing = await get_entry_by_movie_id(session, owner_id, movie.id)
    new_watch = WatchRecord(
        id=str(uuid.uuid4()),
        watched_at=watched_at,
        rating=rating,
        source=source,
        external_key=external_key,
        notes=notes,
        would_not_rewatch=would_not_rewatch,
        watch_format=normalize_watch_format(watch_format),
        watched_with=normalize_watched_with(watched_with),
    )

    if existing is None:
        agg = LibraryEntryAggregate.create_initial(
            entry_id=str(uuid.uuid4()),
            owner_id=owner_id,
            movie_id=movie.id,
            watch=new_watch,
            is_favorite=bool(is_favorite) if is_favorite is not None else False,
            tags=list(normalize_entry_tags(tags)),
        )
        entry_model = LibraryEntryModel(
            id=agg.id,
            owner_id=owner_id.value,
            movie_id=movie.id,
            current_rating=agg.current_rating,
            watch_count=agg.watch_count,
            first_watched_at=agg.first_watched_at,
            last_watched_at=agg.last_watched_at,
            is_favorite=agg.is_favorite,
            tags=list(agg.tags),
            created_at=now,
            updated_at=now,
        )
        watch_model = WatchEventModel(
            id=new_watch.id,
            library_entry_id=agg.id,
            owner_id=owner_id.value,
            watched_at=new_watch.watched_at,
            rating=new_watch.rating,
            source=new_watch.source,
            external_key=new_watch.external_key,
            notes=new_watch.notes,
            would_not_rewatch=new_watch.would_not_rewatch,
            watch_format=new_watch.watch_format,
            watched_with=list(new_watch.watched_with),
            created_at=now,
            updated_at=now,
        )
        entry_model.watches = [watch_model]
        session.add(entry_model)
        await session.flush()
        return entry_model

    agg = _to_aggregate(existing).record_watch(new_watch)
    watch_model = WatchEventModel(
        id=new_watch.id,
        library_entry_id=existing.id,
        owner_id=owner_id.value,
        watched_at=new_watch.watched_at,
        rating=new_watch.rating,
        source=new_watch.source,
        external_key=new_watch.external_key,
        notes=new_watch.notes,
        would_not_rewatch=new_watch.would_not_rewatch,
        watch_format=new_watch.watch_format,
        watched_with=list(new_watch.watched_with),
        created_at=now,
        updated_at=now,
    )
    session.add(watch_model)
    existing.watches.append(watch_model)
    existing.current_rating = agg.current_rating
    existing.watch_count = agg.watch_count
    existing.first_watched_at = agg.first_watched_at
    existing.last_watched_at = agg.last_watched_at
    if is_favorite is not None:
        existing.is_favorite = is_favorite
    if tags is not None:
        existing.tags = list(normalize_entry_tags(tags))
    existing.updated_at = now
    await session.flush()
    return existing


async def list_library_entries(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    page: int,
    page_size: int,
    sort: SortMode,
) -> tuple[list[tuple[LibraryEntryModel, MovieModel]], int]:
    """Return deterministically paginated library entries with total count."""
    total = int(
        await session.scalar(
            select(func.count(LibraryEntryModel.id)).where(
                LibraryEntryModel.owner_id == owner_id.value
            )
        )
        or 0
    )
    order_cols = {
        "recent": (LibraryEntryModel.last_watched_at.desc(), LibraryEntryModel.id.desc()),
        "rating": (
            LibraryEntryModel.current_rating.desc(),
            LibraryEntryModel.last_watched_at.desc(),
            LibraryEntryModel.id.desc(),
        ),
        "title": (MovieModel.title.asc(), LibraryEntryModel.id.asc()),
    }[sort]
    stmt = (
        select(LibraryEntryModel, MovieModel)
        .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
        .options(selectinload(LibraryEntryModel.watches))
        .where(LibraryEntryModel.owner_id == owner_id.value)
        .order_by(*order_cols)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = (await session.execute(stmt)).all()
    return [(r[0], r[1]) for r in rows], total


async def list_watch_events(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    page: int,
    page_size: int,
    sort: WatchSortMode,
    filters: WatchFilterParams | None = None,
) -> tuple[list[tuple[WatchEventModel, LibraryEntryModel, MovieModel, int]], int]:
    """Return deterministically paginated per-watch feed tiles with watch numbers."""
    return await query_watch_events(
        session,
        owner_id=owner_id,
        page=page,
        page_size=page_size,
        sort=sort,
        filters=filters,
    )


async def update_watch_in_library(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    watch_id: str,
    rating: int | None,
    watched_at: datetime | None,
    notes: str | None = None,
    notes_provided: bool = False,
    would_not_rewatch: bool | None = None,
    watch_format: str | None = None,
    watch_format_provided: bool = False,
    watched_with: list[str] | None = None,
    is_favorite: bool | None = None,
    tags: list[str] | None = None,
) -> tuple[LibraryEntryModel, MovieModel] | None:
    """Update a single WatchEventModel and recompute summary fields on its parent entry."""
    watch_row = await session.scalar(
        select(WatchEventModel).where(
            WatchEventModel.id == watch_id,
            WatchEventModel.owner_id == owner_id.value,
        )
    )
    if watch_row is None:
        return None
    pair = await get_entry_by_id(session, owner_id, watch_row.library_entry_id)
    if pair is None:
        return None
    entry_model, movie_model = pair
    agg = _to_aggregate(entry_model).edit_watch(watch_id, watched_at=watched_at, rating=rating)

    now = datetime.now(UTC)
    for w_model in entry_model.watches:
        if w_model.id == watch_id:
            if rating is not None:
                w_model.rating = rating
            if watched_at is not None:
                w_model.watched_at = agg.watches[
                    [w.id for w in agg.watches].index(watch_id)
                ].watched_at
            if notes_provided:
                w_model.notes = normalize_watch_notes(notes)
            if would_not_rewatch is not None:
                w_model.would_not_rewatch = would_not_rewatch
            if watch_format_provided:
                w_model.watch_format = normalize_watch_format(watch_format)
            if watched_with is not None:
                w_model.watched_with = list(normalize_watched_with(watched_with))
            w_model.updated_at = now
    if is_favorite is not None:
        entry_model.is_favorite = is_favorite
    if tags is not None:
        entry_model.tags = list(normalize_entry_tags(tags))
    entry_model.current_rating = agg.current_rating
    entry_model.first_watched_at = agg.first_watched_at
    entry_model.last_watched_at = agg.last_watched_at
    entry_model.updated_at = now
    await session.flush()
    return entry_model, movie_model


async def delete_watch_from_library(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    watch_id: str,
) -> bool:
    """Delete a watch event (and parent entry if it was the last watch)."""
    watch_row = await session.scalar(
        select(WatchEventModel).where(
            WatchEventModel.id == watch_id,
            WatchEventModel.owner_id == owner_id.value,
        )
    )
    if watch_row is None:
        return False
    pair = await get_entry_by_id(session, owner_id, watch_row.library_entry_id)
    if pair is None:
        return False
    entry_model, _ = pair
    remaining = _to_aggregate(entry_model).remove_watch(watch_id)
    if remaining is None:
        await session.delete(entry_model)
    else:
        await session.delete(watch_row)
        entry_model.current_rating = remaining.current_rating
        entry_model.watch_count = remaining.watch_count
        entry_model.first_watched_at = remaining.first_watched_at
        entry_model.last_watched_at = remaining.last_watched_at
        entry_model.updated_at = datetime.now(UTC)
    await session.flush()
    return True
