"""Repository layer mapping LibraryEntryAggregate to SQLAlchemy models."""

from __future__ import annotations

import uuid
from collections.abc import Sequence
from datetime import UTC, datetime
from typing import cast

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from catalog.models import MovieModel
from core.owner import OwnerId
from library.domain import (
    LibraryEntryAggregate,
    WatchRecord,
    WatchSource,
    merge_entry_tags,
    merge_standout_aspects,
    merge_watched_with,
    normalize_entry_tags,
    normalize_standout_aspects,
    normalize_watch_format,
    normalize_watch_platform,
    normalize_watched_with,
)
from library.models import LibraryEntryModel, WatchEventModel
from library.queries import get_entry_by_id, get_entry_by_movie_id
from library.ranking_models import MovieDuelModel, MovieRankModel
from library.watchlist_models import WatchlistEntryModel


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
            watch_platform=normalize_watch_platform(w.watch_platform),
            standout_aspects=normalize_standout_aspects(w.standout_aspects),
            has_exact_date=bool(w.has_exact_date),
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


async def add_watch_to_library(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    movie: MovieModel,
    rating: float,
    watched_at: datetime,
    source: WatchSource = "manual",
    external_key: str | None = None,
    notes: str | None = None,
    would_not_rewatch: bool = False,
    watch_format: str | None = None,
    watch_platform: str | None = None,
    standout_aspects: Sequence[str] | None = None,
    has_exact_date: bool = True,
    watched_with: list[str] | None = None,
    is_favorite: bool | None = None,
    tags: list[str] | None = None,
    existing_entry: LibraryEntryModel | None = None,
    existing_entry_loaded: bool = False,
) -> LibraryEntryModel:
    """Create a LibraryEntryModel or append a rewatch WatchEventModel."""
    now = datetime.now(UTC)
    existing = (
        existing_entry
        if existing_entry_loaded
        else await get_entry_by_movie_id(session, owner_id, movie.id)
    )
    new_watch = WatchRecord(
        id=str(uuid.uuid4()),
        watched_at=watched_at,
        rating=rating,
        source=source,
        external_key=external_key,
        notes=notes,
        would_not_rewatch=would_not_rewatch,
        watch_format=normalize_watch_format(watch_format),
        watch_platform=normalize_watch_platform(watch_platform),
        standout_aspects=normalize_standout_aspects(standout_aspects),
        has_exact_date=has_exact_date,
        watched_with=normalize_watched_with(watched_with),
    )

    if existing is None:
        wl_tags = await session.scalar(
            select(WatchlistEntryModel.tags).where(
                WatchlistEntryModel.owner_id == owner_id.value,
                WatchlistEntryModel.movie_id == movie.id,
            )
        )
        initial_tags = list(merge_entry_tags(wl_tags or (), tags))
        agg = LibraryEntryAggregate.create_initial(
            entry_id=str(uuid.uuid4()),
            owner_id=owner_id,
            movie_id=movie.id,
            watch=new_watch,
            is_favorite=bool(is_favorite) if is_favorite is not None else False,
            tags=initial_tags,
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
            watch_platform=new_watch.watch_platform,
            standout_aspects=list(new_watch.standout_aspects),
            has_exact_date=new_watch.has_exact_date,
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


async def update_watch_in_library(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    watch_id: str,
    rating: float | None,
    watched_at: datetime | None,
    notes: str | None = None,
    notes_provided: bool = False,
    would_not_rewatch: bool | None = None,
    watch_format: str | None = None,
    watch_format_provided: bool = False,
    watch_platform: str | None = None,
    watch_platform_provided: bool = False,
    standout_aspects: Sequence[str] | None = None,
    has_exact_date: bool | None = None,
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
    agg = _to_aggregate(entry_model).edit_watch(
        watch_id,
        watched_at=watched_at,
        rating=rating,
        notes=notes,
        notes_provided=notes_provided,
        would_not_rewatch=would_not_rewatch,
        watch_format=watch_format,
        watch_format_provided=watch_format_provided,
        watch_platform=watch_platform,
        watch_platform_provided=watch_platform_provided,
        standout_aspects=standout_aspects,
        has_exact_date=has_exact_date,
        watched_with=watched_with,
        is_favorite=is_favorite,
        tags=tags,
    )

    now = datetime.now(UTC)
    updated_rec = next(w for w in agg.watches if w.id == watch_id)
    for w_model in entry_model.watches:
        if w_model.id == watch_id:
            w_model.rating = updated_rec.rating
            w_model.watched_at = updated_rec.watched_at
            w_model.notes = updated_rec.notes
            w_model.would_not_rewatch = updated_rec.would_not_rewatch
            w_model.watch_format = updated_rec.watch_format
            w_model.watch_platform = updated_rec.watch_platform
            w_model.standout_aspects = list(updated_rec.standout_aspects)
            w_model.has_exact_date = updated_rec.has_exact_date
            w_model.watched_with = list(updated_rec.watched_with)
            w_model.updated_at = now
    entry_model.is_favorite = agg.is_favorite
    entry_model.tags = list(agg.tags)
    entry_model.current_rating = agg.current_rating
    entry_model.first_watched_at = agg.first_watched_at
    entry_model.last_watched_at = agg.last_watched_at
    entry_model.updated_at = now
    await session.flush()
    return entry_model, movie_model


async def bulk_update_watches_in_library(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    watch_ids: Sequence[str],
    watch_format: str | None = None,
    watch_format_provided: bool = False,
    watch_platform: str | None = None,
    watch_platform_provided: bool = False,
    add_standout_aspects: Sequence[str] | None = None,
    has_exact_date: bool | None = None,
    would_not_rewatch: bool | None = None,
    add_watched_with: Sequence[str] | None = None,
    is_favorite: bool | None = None,
    add_tags: Sequence[str] | None = None,
) -> tuple[list[str], list[tuple[LibraryEntryModel, MovieModel]]] | None:
    """Transactionally update multiple watches and parent entries in one repository call."""
    watch_rows = list(
        (
            await session.scalars(
                select(WatchEventModel).where(
                    WatchEventModel.owner_id == owner_id.value,
                    WatchEventModel.id.in_(list(watch_ids)),
                )
            )
        ).all()
    )
    if len(watch_rows) != len(watch_ids):
        return None

    entry_ids = list(dict.fromkeys(w.library_entry_id for w in watch_rows))
    entry_pairs = (
        await session.execute(
            select(LibraryEntryModel, MovieModel)
            .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
            .options(selectinload(LibraryEntryModel.watches))
            .where(
                LibraryEntryModel.owner_id == owner_id.value,
                LibraryEntryModel.id.in_(entry_ids),
            )
        )
    ).all()
    now = datetime.now(UTC)
    next_fmt = normalize_watch_format(watch_format) if watch_format_provided else None
    next_platform = normalize_watch_platform(watch_platform) if watch_platform_provided else None
    for w in watch_rows:
        if watch_format_provided:
            w.watch_format = next_fmt
        if watch_platform_provided:
            w.watch_platform = next_platform
        if add_standout_aspects:
            w.standout_aspects = list(
                merge_standout_aspects(w.standout_aspects, add_standout_aspects)
            )
        if has_exact_date is not None:
            w.has_exact_date = has_exact_date
        if would_not_rewatch is not None:
            w.would_not_rewatch = would_not_rewatch
        if add_watched_with:
            w.watched_with = list(merge_watched_with(w.watched_with, add_watched_with))
        w.updated_at = now

    for entry, _ in entry_pairs:
        if is_favorite is not None:
            entry.is_favorite = is_favorite
        if add_tags:
            entry.tags = list(merge_entry_tags(entry.tags, add_tags))
        entry.updated_at = now

    await session.flush()
    return [w.id for w in watch_rows], [(pair[0], pair[1]) for pair in entry_pairs]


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


async def purge_owner_library(session: AsyncSession, owner_id: OwnerId) -> int:
    """Delete all watch, library, watchlist, and ranking rows for owner_id."""
    res_duels = await session.execute(
        delete(MovieDuelModel).where(MovieDuelModel.owner_id == owner_id.value)
    )
    res_ranks = await session.execute(
        delete(MovieRankModel).where(MovieRankModel.owner_id == owner_id.value)
    )
    res_watches = await session.execute(
        delete(WatchEventModel).where(WatchEventModel.owner_id == owner_id.value)
    )
    res_entries = await session.execute(
        delete(LibraryEntryModel).where(LibraryEntryModel.owner_id == owner_id.value)
    )
    res_watchlist = await session.execute(
        delete(WatchlistEntryModel).where(WatchlistEntryModel.owner_id == owner_id.value)
    )
    return sum(
        int(getattr(res, "rowcount", 0) or 0)
        for res in (res_duels, res_ranks, res_watches, res_entries, res_watchlist)
    )
