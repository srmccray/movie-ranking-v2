"""SQLAlchemy ORM models for library_entries and watch_events."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.database import Base
from core.owner import OwnerId


class LibraryEntryModel(Base):
    """Owner-scoped movie library entry caching summary watch metadata."""

    __tablename__ = "library_entries"
    __table_args__ = (
        UniqueConstraint("owner_id", "movie_id", name="uq_library_owner_movie"),
        CheckConstraint(
            "current_rating >= 1 AND current_rating <= 5",
            name="ck_library_entries_current_rating",
        ),
        CheckConstraint("watch_count >= 1", name="ck_library_entries_watch_count"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    movie_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("movies.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    current_rating: Mapped[int] = mapped_column(Integer, nullable=False)
    watch_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    first_watched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_watched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_favorite: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    tags: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )

    watches: Mapped[list[WatchEventModel]] = relationship(
        back_populates="entry",
        cascade="all, delete-orphan",
        order_by="WatchEventModel.watched_at.desc(), WatchEventModel.id.desc()",
    )


class WatchEventModel(Base):
    """Individual watch or rewatch event belonging to a LibraryEntryModel."""

    __tablename__ = "watch_events"
    __table_args__ = (
        UniqueConstraint("library_entry_id", "external_key", name="uq_watch_entry_external_key"),
        Index("ix_watch_events_owner_watched_id", "owner_id", "watched_at", "id"),
        Index("ix_watch_events_owner_external_key", "owner_id", "external_key"),
        CheckConstraint("rating >= 1 AND rating <= 5", name="ck_watch_events_rating"),
        CheckConstraint(
            "watch_format IS NULL OR watch_format IN ('theater', 'home', 'airplane')",
            name="ck_watch_events_watch_format",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    library_entry_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("library_entries.id", ondelete="CASCADE"), index=True, nullable=False
    )
    owner_id: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    watched_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), index=True, nullable=False
    )
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    source: Mapped[str] = mapped_column(String(32), nullable=False, default="manual")
    external_key: Mapped[str | None] = mapped_column(String(128), nullable=True)
    notes: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    would_not_rewatch: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    watch_format: Mapped[str | None] = mapped_column(String(24), nullable=True)
    watched_with: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )

    entry: Mapped[LibraryEntryModel] = relationship(back_populates="watches")


async def purge_owner_library(session: AsyncSession, owner_id: OwnerId) -> int:
    """Delete all watch_events and library_entries for owner_id on user.deleted."""
    from sqlalchemy import delete

    res_watches = await session.execute(
        delete(WatchEventModel).where(WatchEventModel.owner_id == owner_id.value)
    )
    res_entries = await session.execute(
        delete(LibraryEntryModel).where(LibraryEntryModel.owner_id == owner_id.value)
    )
    w_count = int(getattr(res_watches, "rowcount", 0) or 0)
    e_count = int(getattr(res_entries, "rowcount", 0) or 0)
    return w_count + e_count
