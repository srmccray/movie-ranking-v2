"""Transactional People & Tag vocabulary hygiene router (PRD-0015, TASK-0155)."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db_session
from core.errors import ValidationProblem
from core.owner import OwnerId
from library.domain import (
    VocabularyKind,
    delete_entry_tag,
    delete_person_token,
    rename_entry_tag,
    rename_person_token,
)
from library.models import LibraryEntryModel, WatchEventModel
from library.queries import query_owner_vocabulary
from library.schemas import LibraryVocabularyDTO, VocabularyItemDTO
from library.watchlist_models import WatchlistEntryModel


class VocabularyRenameRequestDTO(BaseModel):
    """Request payload for POST /api/v1/library/vocabulary/rename."""

    kind: VocabularyKind
    source: str = Field(min_length=1, max_length=64)
    target: str = Field(min_length=1, max_length=64)


class VocabularyDeleteRequestDTO(BaseModel):
    """Request payload for POST /api/v1/library/vocabulary/delete."""

    kind: VocabularyKind
    value: str = Field(min_length=1, max_length=64)


class VocabularyMutationResponseDTO(BaseModel):
    """Affected counts and refreshed owner vocabulary after rename/merge/delete."""

    kind: VocabularyKind
    updated_watches: int
    updated_library_entries: int
    updated_watchlist_entries: int
    total_updated: int
    vocabulary: LibraryVocabularyDTO


def _build_vocab_dto(
    tags: tuple[tuple[str, int], ...],
    watched_with: tuple[tuple[str, int], ...],
    wl_tags: tuple[tuple[str, int], ...],
    wl_recs: tuple[tuple[str, int], ...],
    watch_platforms: tuple[tuple[str, int], ...],
) -> LibraryVocabularyDTO:
    return LibraryVocabularyDTO(
        tags=[VocabularyItemDTO(value=v, count=c) for v, c in tags],
        watched_with=[VocabularyItemDTO(value=v, count=c) for v, c in watched_with],
        watchlist_tags=[VocabularyItemDTO(value=v, count=c) for v, c in wl_tags],
        recommended_by=[VocabularyItemDTO(value=v, count=c) for v, c in wl_recs],
        watch_platforms=[VocabularyItemDTO(value=v, count=c) for v, c in watch_platforms],
    )


async def _apply_tag_mutation(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    source: str,
    target: str | None,
) -> tuple[int, int, int]:
    now = datetime.now(UTC)
    lib_entries = (
        await session.scalars(
            select(LibraryEntryModel).where(LibraryEntryModel.owner_id == owner_id.value)
        )
    ).all()
    wl_entries = (
        await session.scalars(
            select(WatchlistEntryModel).where(WatchlistEntryModel.owner_id == owner_id.value)
        )
    ).all()
    updated_lib = 0
    for entry in lib_entries:
        next_tags, changed = (
            rename_entry_tag(entry.tags, source, target)
            if target is not None
            else delete_entry_tag(entry.tags, source)
        )
        if changed:
            entry.tags = list(next_tags)
            entry.updated_at = now
            updated_lib += 1

    updated_wl = 0
    for wl in wl_entries:
        next_tags, changed = (
            rename_entry_tag(wl.tags, source, target)
            if target is not None
            else delete_entry_tag(wl.tags, source)
        )
        if changed:
            wl.tags = list(next_tags)
            wl.updated_at = now
            updated_wl += 1

    return 0, updated_lib, updated_wl


async def _apply_person_mutation(
    session: AsyncSession,
    *,
    owner_id: OwnerId,
    source: str,
    target: str | None,
) -> tuple[int, int, int]:
    now = datetime.now(UTC)
    watches = (
        await session.scalars(
            select(WatchEventModel).where(WatchEventModel.owner_id == owner_id.value)
        )
    ).all()
    wl_entries = (
        await session.scalars(
            select(WatchlistEntryModel).where(WatchlistEntryModel.owner_id == owner_id.value)
        )
    ).all()

    updated_watches = 0
    for watch in watches:
        next_people, changed = (
            rename_person_token(watch.watched_with, source, target)
            if target is not None
            else delete_person_token(watch.watched_with, source)
        )
        if changed:
            watch.watched_with = list(next_people)
            watch.updated_at = now
            updated_watches += 1

    updated_wl = 0
    for wl in wl_entries:
        next_people, changed = (
            rename_person_token(wl.recommended_by, source, target)
            if target is not None
            else delete_person_token(wl.recommended_by, source)
        )
        if changed:
            wl.recommended_by = list(next_people)
            wl.updated_at = now
            updated_wl += 1

    return updated_watches, 0, updated_wl


def build_vocabulary_router(current_owner_dep: Callable[..., Awaitable[OwnerId]]) -> APIRouter:
    """Create the owner-scoped transactional vocabulary rename/merge/delete router."""
    router = APIRouter()

    @router.post("/vocabulary/rename", response_model=VocabularyMutationResponseDTO)
    async def rename_vocabulary_token(
        body: VocabularyRenameRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> VocabularyMutationResponseDTO:
        try:
            if body.kind == "tag":
                uw, ulib, uwl = await _apply_tag_mutation(
                    session, owner_id=owner_id, source=body.source, target=body.target
                )
            else:
                uw, ulib, uwl = await _apply_person_mutation(
                    session, owner_id=owner_id, source=body.source, target=body.target
                )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        await session.commit()
        vocab = await query_owner_vocabulary(session, owner_id=owner_id)
        return VocabularyMutationResponseDTO(
            kind=body.kind,
            updated_watches=uw,
            updated_library_entries=ulib,
            updated_watchlist_entries=uwl,
            total_updated=uw + ulib + uwl,
            vocabulary=_build_vocab_dto(*vocab),
        )

    @router.post("/vocabulary/delete", response_model=VocabularyMutationResponseDTO)
    async def delete_vocabulary_token(
        body: VocabularyDeleteRequestDTO,
        owner_id: OwnerId = Depends(current_owner_dep),
        session: AsyncSession = Depends(get_db_session),
    ) -> VocabularyMutationResponseDTO:
        try:
            if body.kind == "tag":
                uw, ulib, uwl = await _apply_tag_mutation(
                    session, owner_id=owner_id, source=body.value, target=None
                )
            else:
                uw, ulib, uwl = await _apply_person_mutation(
                    session, owner_id=owner_id, source=body.value, target=None
                )
        except ValueError as exc:
            raise ValidationProblem(str(exc)) from exc
        await session.commit()
        vocab = await query_owner_vocabulary(session, owner_id=owner_id)
        return VocabularyMutationResponseDTO(
            kind=body.kind,
            updated_watches=uw,
            updated_library_entries=ulib,
            updated_watchlist_entries=uwl,
            total_updated=uw + ulib + uwl,
            vocabulary=_build_vocab_dto(*vocab),
        )

    return router
