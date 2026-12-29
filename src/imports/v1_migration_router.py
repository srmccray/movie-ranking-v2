"""Idempotent v1 Neon ratings migration import and verification router."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from datetime import date, datetime

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from catalog.domain import CatalogMovie, merge_catalog_metadata
from catalog.models import MovieModel, upsert_many_from_catalog
from catalog.ports import MovieMetadataPort
from core.database import get_db_session
from core.errors import ProblemException
from core.owner import OwnerId
from imports.domain import V1RankingRecord, compute_v1_checksum, v1_watch_external_key
from library.watches.models import LibraryEntryModel, WatchEventModel
from library.watches.repository import add_watch_to_library


class V1MovieDTO(BaseModel):
    """Movie payload inside a versioned v1 export bundle."""

    tmdb_id: int = Field(ge=1)
    title: str = Field(min_length=1, max_length=255)
    year: int | None = None
    poster_url: str | None = None
    genre_ids: list[int] = Field(default_factory=list)
    runtime_minutes: int | None = None
    release_date: date | None = None
    vote_average: float | None = None
    vote_count: int | None = None
    original_language: str | None = None


class V1RankingDTO(BaseModel):
    """Ranking payload inside a versioned v1 export bundle."""

    tmdb_id: int = Field(ge=1)
    rating: int = Field(ge=1, le=5)
    rated_at: datetime


class V1ManifestDTO(BaseModel):
    """Checksum and count manifest for v1 export bundles."""

    version: str = "1.0"
    movie_count: int = Field(ge=0)
    ranking_count: int = Field(ge=0)
    sha256_checksum: str = Field(min_length=64, max_length=64)


class V1MigrationBundleDTO(BaseModel):
    """Full versioned v1 ratings export payload."""

    manifest: V1ManifestDTO
    movies: list[V1MovieDTO]
    rankings: list[V1RankingDTO]


class V1MigrationResultDTO(BaseModel):
    """Idempotent migration summary returned after import."""

    movies_upserted: int
    movies_enriched_from_tmdb: int
    watches_created: int
    duplicates_skipped: int
    sha256_checksum: str


class V1MigrationVerifyDTO(BaseModel):
    """Parity verification report computed from persisted v2 rows."""

    movie_count: int
    ranking_count: int
    sha256_checksum: str


def _v1_movie_to_catalog(movie: V1MovieDTO) -> CatalogMovie:
    return CatalogMovie(
        tmdb_id=movie.tmdb_id,
        title=movie.title,
        year=movie.year,
        poster_url=movie.poster_url,
        genre_ids=tuple(movie.genre_ids),
        release_date=movie.release_date,
        runtime_minutes=movie.runtime_minutes,
        vote_average=movie.vote_average,
        vote_count=movie.vote_count,
        original_language=movie.original_language,
    )


def build_v1_migration_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the v1 migration import and verification router."""
    router = APIRouter(prefix="/api/v1/imports/v1-migration", tags=["imports"])

    @router.post("", response_model=V1MigrationResultDTO)
    async def import_v1_bundle(
        request: Request,
        bundle: V1MigrationBundleDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> V1MigrationResultDTO:
        records = [
            V1RankingRecord(tmdb_id=r.tmdb_id, rating=r.rating, rated_at=r.rated_at)
            for r in bundle.rankings
        ]
        expected_checksum = compute_v1_checksum(records)
        if bundle.manifest.sha256_checksum != expected_checksum:
            raise ProblemException("v1 migration bundle checksum mismatch.")
        if bundle.manifest.movie_count != len(
            bundle.movies
        ) or bundle.manifest.ranking_count != len(bundle.rankings):
            raise ProblemException("v1 migration manifest counts do not match payload.")

        port: MovieMetadataPort = request.app.state.movie_metadata_port
        sem = asyncio.Semaphore(8)

        async def _fetch_live(tmdb_id: int) -> CatalogMovie | None:
            async with sem:
                return await port.get_movie(tmdb_id)

        live_results = await asyncio.gather(*(_fetch_live(m.tmdb_id) for m in bundle.movies))
        catalog_batch: list[CatalogMovie] = []
        enriched_count = 0
        for m, live_vo in zip(bundle.movies, live_results, strict=True):
            fallback_vo = _v1_movie_to_catalog(m)
            if live_vo is not None:
                catalog_vo = merge_catalog_metadata(fallback_vo, live_vo)
                enriched_count += 1
            else:
                catalog_vo = fallback_vo
            catalog_batch.append(catalog_vo)
        movie_models = await upsert_many_from_catalog(session, catalog_batch)

        movie_ids_list = [m.id for m in movie_models.values()]
        entries_by_movie_id: dict[str, LibraryEntryModel] = {}
        if movie_ids_list:
            existing_entries = (
                await session.scalars(
                    select(LibraryEntryModel)
                    .options(selectinload(LibraryEntryModel.watches))
                    .where(
                        LibraryEntryModel.owner_id == owner_id.value,
                        LibraryEntryModel.movie_id.in_(movie_ids_list),
                    )
                )
            ).all()
            entries_by_movie_id = {e.movie_id: e for e in existing_entries}

        existing_keys = set(
            (
                await session.scalars(
                    select(WatchEventModel.external_key).where(
                        WatchEventModel.owner_id == owner_id.value,
                        WatchEventModel.external_key.is_not(None),
                    )
                )
            ).all()
        )

        created = 0
        duplicates = 0
        for r in bundle.rankings:
            movie_model = movie_models.get(r.tmdb_id)
            if movie_model is None:
                raise ProblemException(f"Ranking references missing movie tmdb_id={r.tmdb_id}.")
            ext_key = v1_watch_external_key(r.tmdb_id, r.rated_at)
            if ext_key in existing_keys:
                duplicates += 1
                continue
            entry = await add_watch_to_library(
                session,
                owner_id=owner_id,
                movie=movie_model,
                rating=r.rating,
                watched_at=r.rated_at,
                source="v1_migration",
                external_key=ext_key,
                existing_entry=entries_by_movie_id.get(movie_model.id),
                existing_entry_loaded=True,
            )
            entries_by_movie_id[movie_model.id] = entry
            existing_keys.add(ext_key)
            created += 1

        await session.commit()
        return V1MigrationResultDTO(
            movies_upserted=len(movie_models),
            movies_enriched_from_tmdb=enriched_count,
            watches_created=created,
            duplicates_skipped=duplicates,
            sha256_checksum=expected_checksum,
        )

    @router.get("/verify", response_model=V1MigrationVerifyDTO)
    async def verify_v1_migration(
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> V1MigrationVerifyDTO:
        stmt = (
            select(MovieModel.tmdb_id, WatchEventModel.rating, WatchEventModel.watched_at)
            .join(LibraryEntryModel, LibraryEntryModel.id == WatchEventModel.library_entry_id)
            .join(MovieModel, MovieModel.id == LibraryEntryModel.movie_id)
            .where(
                WatchEventModel.owner_id == owner_id.value,
                WatchEventModel.source == "v1_migration",
            )
        )
        rows = (await session.execute(stmt)).all()
        records = [
            V1RankingRecord(tmdb_id=r[0], rating=int(round(r[1])), rated_at=r[2]) for r in rows
        ]
        unique_tmdbs = {r.tmdb_id for r in records}
        return V1MigrationVerifyDTO(
            movie_count=len(unique_tmdbs),
            ranking_count=len(records),
            sha256_checksum=compute_v1_checksum(records),
        )

    return router
