"""SQLAlchemy ORM model and repository helpers for cached catalog movies."""

from __future__ import annotations

import uuid
from collections.abc import Sequence
from datetime import UTC, date, datetime

from sqlalchemy import JSON, BigInteger, Date, DateTime, Float, Integer, String, Text, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Mapped, mapped_column

from catalog.domain import CatalogMovie, merge_catalog_metadata
from catalog.ports import MovieMetadataPort
from core.database import Base
from core.errors import NotFoundProblem


class MovieModel(Base):
    """Persisted movie metadata cached from MovieMetadataPort."""

    __tablename__ = "movies"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tmdb_id: Mapped[int] = mapped_column(Integer, unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    poster_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    genre_ids: Mapped[list[int]] = mapped_column(JSON, nullable=False, default=list)
    release_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    runtime_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    vote_average: Mapped[float | None] = mapped_column(Float, nullable=True)
    original_language: Mapped[str | None] = mapped_column(String(16), nullable=True)
    vote_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    overview: Mapped[str | None] = mapped_column(Text, nullable=True)
    tagline: Mapped[str | None] = mapped_column(String(512), nullable=True)
    backdrop_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    imdb_id: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    budget: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    revenue: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    director: Mapped[str | None] = mapped_column(String(255), nullable=True)
    top_cast: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )

    def to_catalog_movie(self) -> CatalogMovie:
        """Convert persisted ORM row into a CatalogMovie value object."""
        return CatalogMovie(
            tmdb_id=self.tmdb_id,
            title=self.title,
            year=self.year,
            poster_url=self.poster_url,
            genre_ids=tuple(self.genre_ids or ()),
            release_date=self.release_date,
            runtime_minutes=self.runtime_minutes,
            vote_average=self.vote_average,
            original_language=self.original_language,
            vote_count=self.vote_count,
            overview=self.overview,
            tagline=self.tagline,
            backdrop_url=self.backdrop_url,
            imdb_id=self.imdb_id,
            budget=self.budget,
            revenue=self.revenue,
            director=self.director,
            top_cast=tuple(self.top_cast or ()),
        )


def _apply_catalog_fields(model: MovieModel, merged: CatalogMovie, now: datetime) -> None:
    model.title = merged.title
    model.year = merged.year
    model.poster_url = merged.poster_url
    model.genre_ids = list(merged.genre_ids)
    model.release_date = merged.release_date
    model.runtime_minutes = merged.runtime_minutes
    model.vote_average = merged.vote_average
    model.original_language = merged.original_language
    model.vote_count = merged.vote_count
    model.overview = merged.overview
    model.tagline = merged.tagline
    model.backdrop_url = merged.backdrop_url
    model.imdb_id = merged.imdb_id
    model.budget = merged.budget
    model.revenue = merged.revenue
    model.director = merged.director
    model.top_cast = list(merged.top_cast)
    model.updated_at = now


async def upsert_from_catalog(session: AsyncSession, movie: CatalogMovie) -> MovieModel:
    """Insert or non-destructively merge a MovieModel from a CatalogMovie value object."""
    now = datetime.now(UTC)
    existing = await session.scalar(select(MovieModel).where(MovieModel.tmdb_id == movie.tmdb_id))
    if existing is not None:
        merged = merge_catalog_metadata(existing.to_catalog_movie(), movie)
        _apply_catalog_fields(existing, merged, now)
        await session.flush()
        return existing

    created = MovieModel(
        id=str(uuid.uuid4()),
        tmdb_id=movie.tmdb_id,
        created_at=now,
        updated_at=now,
    )
    _apply_catalog_fields(created, movie, now)
    try:
        async with session.begin_nested():
            session.add(created)
            await session.flush()
            return created
    except IntegrityError:
        existing_after = await session.scalar(
            select(MovieModel).where(MovieModel.tmdb_id == movie.tmdb_id)
        )
        assert existing_after is not None
        merged = merge_catalog_metadata(existing_after.to_catalog_movie(), movie)
        _apply_catalog_fields(existing_after, merged, now)
        await session.flush()
        return existing_after


async def upsert_many_from_catalog(
    session: AsyncSession, movies: Sequence[CatalogMovie]
) -> dict[int, MovieModel]:
    """Batch-insert or non-destructively merge multiple CatalogMovie rows."""
    if not movies:
        return {}
    now = datetime.now(UTC)
    unique_movies = {m.tmdb_id: m for m in movies}
    existing_rows = (
        await session.scalars(
            select(MovieModel).where(MovieModel.tmdb_id.in_(list(unique_movies.keys())))
        )
    ).all()
    by_tmdb: dict[int, MovieModel] = {m.tmdb_id: m for m in existing_rows}

    for tmdb_id, movie in unique_movies.items():
        existing = by_tmdb.get(tmdb_id)
        if existing is not None:
            merged = merge_catalog_metadata(existing.to_catalog_movie(), movie)
            _apply_catalog_fields(existing, merged, now)
            continue
        created = MovieModel(
            id=str(uuid.uuid4()),
            tmdb_id=tmdb_id,
            created_at=now,
            updated_at=now,
        )
        _apply_catalog_fields(created, movie, now)
        session.add(created)
        by_tmdb[tmdb_id] = created

    await session.flush()
    return by_tmdb


def has_rich_metadata(movie: MovieModel | None) -> bool:
    """Return True when the cached MovieModel already has rich TMDB detail columns."""
    return (
        movie is not None
        and movie.runtime_minutes is not None
        and movie.director is not None
        and movie.overview is not None
    )


async def ensure_rich_catalog_movie(
    session: AsyncSession,
    port: MovieMetadataPort,
    tmdb_id: int,
) -> MovieModel:
    """Return a cached MovieModel with rich metadata, hydrating via port if missing or sparse."""
    existing = await session.scalar(select(MovieModel).where(MovieModel.tmdb_id == tmdb_id))
    if has_rich_metadata(existing):
        assert existing is not None
        return existing

    catalog_movie = await port.get_movie(tmdb_id)
    if catalog_movie is None:
        raise NotFoundProblem(f"Movie tmdb_id={tmdb_id} not found in catalog.")
    return await upsert_from_catalog(session, catalog_movie)
