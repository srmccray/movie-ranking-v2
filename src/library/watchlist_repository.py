"""Repository layer mapping WatchlistEntryAggregate to SQLAlchemy models."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import MovieModel
from core.owner import OwnerId
from library.models import LibraryEntryModel
from library.queries import get_entry_by_movie_id
from library.watchlist_domain import AlreadyWatchedMovieError, WatchlistEntryAggregate
from library.watchlist_models import WatchlistEntryModel


def _to_aggregate(model: WatchlistEntryModel) -> WatchlistEntryAggregate:
    return WatchlistEntryAggregate(
        id=model.id,
        owner_id=OwnerId(model.owner_id),
        movie_id=model.movie_id,
        recommended_at=model.recommended_at,
        recommended_by=tuple(model.recommended_by or ()),
        tags=tuple(model.tags or ()),
        notes=model.notes,
    )


async def upsert_watchlist_entry(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    movie: MovieModel,
    recommended_at: datetime,
    recommended_by: list[str] | None = None,
    tags: list[str] | None = None,
    notes: str | None = None,
) -> tuple[WatchlistEntryModel, bool]:
    """Create a Watchlist entry or merge +1 Recommender onto an existing entry."""
    existing_library = await get_entry_by_movie_id(session, owner_id, movie.id)
    if existing_library is not None:
        raise AlreadyWatchedMovieError(f"'{movie.title}' is already in your watched library.")

    now = datetime.now(UTC)
    existing = await session.scalar(
        select(WatchlistEntryModel).where(
            WatchlistEntryModel.owner_id == owner_id.value,
            WatchlistEntryModel.movie_id == movie.id,
        )
    )
    if existing is None:
        agg = WatchlistEntryAggregate.create(
            watchlist_id=str(uuid.uuid4()),
            owner_id=owner_id,
            movie_id=movie.id,
            recommended_at=recommended_at,
            recommended_by=recommended_by or (),
            tags=tags or (),
            notes=notes,
        )
        model = WatchlistEntryModel(
            id=agg.id,
            owner_id=owner_id.value,
            movie_id=movie.id,
            recommended_at=agg.recommended_at,
            recommended_by=list(agg.recommended_by),
            tags=list(agg.tags),
            notes=agg.notes,
            created_at=now,
            updated_at=now,
        )
        session.add(model)
        await session.flush()
        return model, True

    merged = _to_aggregate(existing).merge_recommendation(
        recommended_at=recommended_at,
        recommended_by=recommended_by,
        tags=tags,
        notes=notes,
    )
    existing.recommended_at = merged.recommended_at
    existing.recommended_by = list(merged.recommended_by)
    existing.tags = list(merged.tags)
    existing.notes = merged.notes
    existing.updated_at = now
    await session.flush()
    return existing, False


async def update_watchlist_entry(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    watchlist_id: str,
    recommended_at: datetime | None = None,
    recommended_by: list[str] | None = None,
    tags: list[str] | None = None,
    notes: str | None = None,
    notes_provided: bool = False,
) -> tuple[WatchlistEntryModel, MovieModel, LibraryEntryModel | None] | None:
    """Update an existing Watchlist entry and return joined movie + optional library entry."""
    stmt = (
        select(WatchlistEntryModel, MovieModel, LibraryEntryModel)
        .join(MovieModel, MovieModel.id == WatchlistEntryModel.movie_id)
        .outerjoin(
            LibraryEntryModel,
            (LibraryEntryModel.movie_id == WatchlistEntryModel.movie_id)
            & (LibraryEntryModel.owner_id == owner_id.value),
        )
        .where(
            WatchlistEntryModel.id == watchlist_id,
            WatchlistEntryModel.owner_id == owner_id.value,
        )
    )
    row = (await session.execute(stmt)).first()
    if row is None:
        return None
    model, movie, library_entry = row[0], row[1], row[2]
    updated = _to_aggregate(model).edit(
        recommended_at=recommended_at,
        recommended_by=recommended_by,
        tags=tags,
        notes=notes,
        notes_provided=notes_provided,
    )
    model.recommended_at = updated.recommended_at
    model.recommended_by = list(updated.recommended_by)
    model.tags = list(updated.tags)
    model.notes = updated.notes
    model.updated_at = datetime.now(UTC)
    await session.flush()
    return model, movie, library_entry


async def delete_watchlist_entry(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    watchlist_id: str,
) -> bool:
    """Delete an owner-scoped Watchlist entry."""
    model = await session.scalar(
        select(WatchlistEntryModel).where(
            WatchlistEntryModel.id == watchlist_id,
            WatchlistEntryModel.owner_id == owner_id.value,
        )
    )
    if model is None:
        return False
    await session.delete(model)
    await session.flush()
    return True
