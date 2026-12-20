"""SQLAlchemy ORM model and repository helpers for cached catalog movies."""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime

from sqlalchemy import JSON, Date, DateTime, Float, Integer, String, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Mapped, mapped_column

from catalog.domain import CatalogMovie
from core.database import Base


class MovieModel(Base):
    """Persisted movie metadata cached from MovieMetadataPort."""

    __tablename__ = "movies"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tmdb_id: Mapped[int] = mapped_column(Integer, unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    poster_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    genre_ids: Mapped[list[int]] = mapped_column(JSON, nullable=False, default=list)
    release_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    runtime_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    vote_average: Mapped[float | None] = mapped_column(Float, nullable=True)
    original_language: Mapped[str | None] = mapped_column(String(16), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )


async def upsert_from_catalog(session: AsyncSession, movie: CatalogMovie) -> MovieModel:
    """Insert or update a MovieModel from a CatalogMovie value object."""
    now = datetime.now(UTC)
    existing = await session.scalar(select(MovieModel).where(MovieModel.tmdb_id == movie.tmdb_id))
    if existing is not None:
        existing.title = movie.title
        existing.year = movie.year
        existing.poster_url = movie.poster_url
        existing.genre_ids = list(movie.genre_ids)
        existing.release_date = movie.release_date
        existing.runtime_minutes = movie.runtime_minutes
        existing.vote_average = movie.vote_average
        existing.original_language = movie.original_language
        existing.updated_at = now
        await session.flush()
        return existing

    created = MovieModel(
        id=str(uuid.uuid4()),
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        poster_url=movie.poster_url,
        genre_ids=list(movie.genre_ids),
        release_date=movie.release_date,
        runtime_minutes=movie.runtime_minutes,
        vote_average=movie.vote_average,
        original_language=movie.original_language,
        created_at=now,
        updated_at=now,
    )
    session.add(created)
    await session.flush()
    return created
