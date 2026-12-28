"""Create watchlist_entries table for movie recommendations."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0008_watchlist_entries"
down_revision: str | Sequence[str] | None = "0007_indexes_and_checks"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "watchlist_entries",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("owner_id", sa.String(length=128), nullable=False),
        sa.Column("movie_id", sa.String(length=36), nullable=False),
        sa.Column("recommended_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("recommended_by", sa.JSON(), nullable=False),
        sa.Column("tags", sa.JSON(), nullable=False),
        sa.Column("notes", sa.String(length=1000), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["movie_id"], ["movies.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("owner_id", "movie_id", name="uq_watchlist_owner_movie"),
    )
    op.create_index("ix_watchlist_entries_owner_id", "watchlist_entries", ["owner_id"])
    op.create_index("ix_watchlist_entries_movie_id", "watchlist_entries", ["movie_id"])
    op.create_index("ix_watchlist_entries_recommended_at", "watchlist_entries", ["recommended_at"])
    op.create_index(
        "ix_watchlist_owner_rec_id",
        "watchlist_entries",
        ["owner_id", "recommended_at", "id"],
    )


def downgrade() -> None:
    op.drop_index("ix_watchlist_owner_rec_id", table_name="watchlist_entries")
    op.drop_index("ix_watchlist_entries_recommended_at", table_name="watchlist_entries")
    op.drop_index("ix_watchlist_entries_movie_id", table_name="watchlist_entries")
    op.drop_index("ix_watchlist_entries_owner_id", table_name="watchlist_entries")
    op.drop_table("watchlist_entries")
