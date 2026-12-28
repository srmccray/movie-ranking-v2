"""Pydantic request and response DTOs for transactional bulk watch enrichment."""

from __future__ import annotations

from pydantic import BaseModel, Field

from library.domain import WatchFormat
from library.schemas import (
    LibraryEntryDTO,
    NormalizedWatchPlatform,
    ValidatedStandoutAspects,
)


class BulkEditWatchesRequestDTO(BaseModel):
    """Payload for PATCH /api/v1/library/watches/bulk."""

    watch_ids: list[str] = Field(min_length=1, max_length=100)
    watch_format: WatchFormat | None = None
    watch_platform: NormalizedWatchPlatform = None
    add_standout_aspects: ValidatedStandoutAspects = None
    has_exact_date: bool | None = None
    add_tags: list[str] | None = None
    add_watched_with: list[str] | None = None
    is_favorite: bool | None = None
    would_not_rewatch: bool | None = None


class BulkEditWatchesResponseDTO(BaseModel):
    """Result of transactional bulk watch enrichment."""

    updated_count: int
    updated_watch_ids: list[str]
    entries: list[LibraryEntryDTO]
