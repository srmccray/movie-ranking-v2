"""Amazon Prime Video CSV preview and idempotent commit router."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter, Depends, File, Request, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from catalog.models import upsert_from_catalog
from catalog.ports import MovieMetadataPort
from core.database import get_db_session
from core.errors import NotFoundProblem, ProblemException
from core.owner import OwnerId
from imports.domain import parse_amazon_prime_csv, score_title_match
from library.models import WatchEventModel
from library.repository import add_watch_to_library


class PrimeProposedMatchDTO(BaseModel):
    """Proposed TMDB match for a parsed Amazon Prime movie row."""

    fingerprint: str
    csv_title: str
    watched_at: datetime | None
    already_imported: bool
    proposed_tmdb_id: int | None
    proposed_title: str | None
    proposed_year: int | None
    confidence: float


class PrimePreviewResponseDTO(BaseModel):
    """Response from POST /api/v1/imports/prime/preview."""

    total_rows: int
    movies_found: int
    tv_shows_filtered: int
    skipped_rows: int
    items: list[PrimeProposedMatchDTO]


class PrimeCommitItemDTO(BaseModel):
    """Single reviewed Prime CSV item to add or skip."""

    tmdb_id: int = Field(ge=1)
    rating: int = Field(default=3, ge=1, le=5)
    watched_at: datetime | None = None
    fingerprint: str = Field(min_length=1, max_length=128)
    action: Literal["add", "skip"] = "add"


class PrimeCommitRequestDTO(BaseModel):
    """Payload for POST /api/v1/imports/prime/commit."""

    items: list[PrimeCommitItemDTO]


class PrimeCommitResponseDTO(BaseModel):
    """Result summary for Prime CSV import commit."""

    added_count: int
    skipped_count: int
    duplicate_count: int


def build_prime_import_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the Amazon Prime CSV import router."""
    router = APIRouter(prefix="/api/v1/imports/prime", tags=["imports"])

    @router.post("/preview", response_model=PrimePreviewResponseDTO)
    async def preview_prime_csv(
        request: Request,
        file: UploadFile = File(...),
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> PrimePreviewResponseDTO:
        raw_bytes = await file.read()
        try:
            parsed = parse_amazon_prime_csv(raw_bytes)
        except ValueError as exc:
            raise ProblemException(str(exc)) from exc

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
        port: MovieMetadataPort = request.app.state.movie_metadata_port
        proposed: list[PrimeProposedMatchDTO] = []
        for movie in parsed.movies:
            candidates = await port.search_movies(movie.title, page=1)
            best = (
                max(candidates, key=lambda c: score_title_match(movie.title, c.title))
                if candidates
                else None
            )
            proposed.append(
                PrimeProposedMatchDTO(
                    fingerprint=movie.fingerprint,
                    csv_title=movie.title,
                    watched_at=movie.watched_at,
                    already_imported=movie.fingerprint in existing_keys,
                    proposed_tmdb_id=best.tmdb_id if best else None,
                    proposed_title=best.title if best else None,
                    proposed_year=best.year if best else None,
                    confidence=score_title_match(movie.title, best.title) if best else 0.0,
                )
            )
        return PrimePreviewResponseDTO(
            total_rows=parsed.total_rows,
            movies_found=len(parsed.movies),
            tv_shows_filtered=parsed.tv_shows_filtered,
            skipped_rows=parsed.skipped_rows,
            items=proposed,
        )

    @router.post("/commit", response_model=PrimeCommitResponseDTO)
    async def commit_prime_import(
        request: Request,
        body: PrimeCommitRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> PrimeCommitResponseDTO:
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
        port: MovieMetadataPort = request.app.state.movie_metadata_port
        added = 0
        skipped = 0
        duplicates = 0

        for item in body.items:
            if item.action == "skip":
                skipped += 1
                continue
            if item.fingerprint in existing_keys:
                duplicates += 1
                continue
            catalog_movie = await port.get_movie(item.tmdb_id)
            if catalog_movie is None:
                raise NotFoundProblem(f"Movie tmdb_id={item.tmdb_id} not found in catalog.")
            movie_model = await upsert_from_catalog(session, catalog_movie)
            await add_watch_to_library(
                session,
                owner_id=owner_id,
                movie=movie_model,
                rating=item.rating,
                watched_at=item.watched_at or datetime.now(UTC),
                source="prime_import",
                external_key=item.fingerprint,
            )
            existing_keys.add(item.fingerprint)
            added += 1

        await session.commit()
        return PrimeCommitResponseDTO(
            added_count=added,
            skipped_count=skipped,
            duplicate_count=duplicates,
        )

    return router
