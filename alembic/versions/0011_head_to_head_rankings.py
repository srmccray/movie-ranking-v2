"""Create movie_ranks and movie_duels tables for standalone head-to-head ranking."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0011_head_to_head_rankings"
down_revision: str | Sequence[str] | None = "0010_watch_platform_aspects"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "movie_ranks",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("owner_id", sa.String(length=128), nullable=False),
        sa.Column("movie_id", sa.String(length=36), nullable=False),
        sa.Column("rank_position", sa.Integer(), nullable=False),
        sa.Column("duel_wins", sa.Integer(), nullable=False),
        sa.Column("duel_losses", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("rank_position >= 1", name="ck_movie_ranks_position"),
        sa.CheckConstraint("duel_wins >= 0", name="ck_movie_ranks_wins"),
        sa.CheckConstraint("duel_losses >= 0", name="ck_movie_ranks_losses"),
        sa.ForeignKeyConstraint(["movie_id"], ["movies.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("owner_id", "movie_id", name="uq_movie_ranks_owner_movie"),
    )
    op.create_index("ix_movie_ranks_owner_id", "movie_ranks", ["owner_id"])
    op.create_index("ix_movie_ranks_movie_id", "movie_ranks", ["movie_id"])
    op.create_index("ix_movie_ranks_owner_pos", "movie_ranks", ["owner_id", "rank_position"])

    op.create_table(
        "movie_duels",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("owner_id", sa.String(length=128), nullable=False),
        sa.Column("winner_movie_id", sa.String(length=36), nullable=False),
        sa.Column("loser_movie_id", sa.String(length=36), nullable=False),
        sa.Column("skipped", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "winner_movie_id != loser_movie_id",
            name="ck_movie_duels_distinct_movies",
        ),
        sa.ForeignKeyConstraint(["winner_movie_id"], ["movies.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["loser_movie_id"], ["movies.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_movie_duels_owner_id", "movie_duels", ["owner_id"])
    op.create_index("ix_movie_duels_winner_movie_id", "movie_duels", ["winner_movie_id"])
    op.create_index("ix_movie_duels_loser_movie_id", "movie_duels", ["loser_movie_id"])
    op.create_index("ix_movie_duels_owner_created", "movie_duels", ["owner_id", "created_at"])


def downgrade() -> None:
    op.drop_index("ix_movie_duels_owner_created", table_name="movie_duels")
    op.drop_index("ix_movie_duels_loser_movie_id", table_name="movie_duels")
    op.drop_index("ix_movie_duels_winner_movie_id", table_name="movie_duels")
    op.drop_index("ix_movie_duels_owner_id", table_name="movie_duels")
    op.drop_table("movie_duels")

    op.drop_index("ix_movie_ranks_owner_pos", table_name="movie_ranks")
    op.drop_index("ix_movie_ranks_movie_id", table_name="movie_ranks")
    op.drop_index("ix_movie_ranks_owner_id", table_name="movie_ranks")
    op.drop_table("movie_ranks")
