"""SQLAlchemy ORM models for standalone head-to-head movie rankings and duels."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from core.database import Base


class MovieRankModel(Base):
    """Owner-scoped contiguous personal rank position for a watched movie."""

    __tablename__ = "movie_ranks"
    __table_args__ = (
        UniqueConstraint("owner_id", "movie_id", name="uq_movie_ranks_owner_movie"),
        Index("ix_movie_ranks_owner_pos", "owner_id", "rank_position"),
        CheckConstraint("rank_position >= 1", name="ck_movie_ranks_position"),
        CheckConstraint("duel_wins >= 0", name="ck_movie_ranks_wins"),
        CheckConstraint("duel_losses >= 0", name="ck_movie_ranks_losses"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    movie_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("movies.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    rank_position: Mapped[int] = mapped_column(Integer, nullable=False)
    duel_wins: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    duel_losses: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )


class MovieDuelModel(Base):
    """Recorded head-to-head duel or skipped comparison between two watched movies."""

    __tablename__ = "movie_duels"
    __table_args__ = (
        Index("ix_movie_duels_owner_created", "owner_id", "created_at"),
        CheckConstraint(
            "winner_movie_id != loser_movie_id",
            name="ck_movie_duels_distinct_movies",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(String(128), index=True, nullable=False)
    winner_movie_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("movies.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    loser_movie_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("movies.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    skipped: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
