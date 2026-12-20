"""Add rich TMDB metadata, credits, and financial columns to movies."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0003_rich_movie_metadata"
down_revision: str | Sequence[str] | None = "0002_catalog_watch_library"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("movies") as batch_op:
        batch_op.alter_column(
            "poster_url",
            existing_type=sa.String(length=512),
            type_=sa.Text(),
            existing_nullable=True,
        )
        batch_op.add_column(sa.Column("vote_count", sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column("overview", sa.Text(), nullable=True))
        batch_op.add_column(sa.Column("tagline", sa.String(length=512), nullable=True))
        batch_op.add_column(sa.Column("backdrop_url", sa.String(length=512), nullable=True))
        batch_op.add_column(sa.Column("imdb_id", sa.String(length=32), nullable=True))
        batch_op.add_column(sa.Column("budget", sa.BigInteger(), nullable=True))
        batch_op.add_column(sa.Column("revenue", sa.BigInteger(), nullable=True))
        batch_op.add_column(sa.Column("director", sa.String(length=255), nullable=True))
        batch_op.add_column(
            sa.Column("top_cast", sa.JSON(), nullable=False, server_default=sa.text("'[]'"))
        )
    op.create_index("ix_movies_imdb_id", "movies", ["imdb_id"])


def downgrade() -> None:
    op.drop_index("ix_movies_imdb_id", table_name="movies")
    with op.batch_alter_table("movies") as batch_op:
        batch_op.drop_column("top_cast")
        batch_op.drop_column("director")
        batch_op.drop_column("revenue")
        batch_op.drop_column("budget")
        batch_op.drop_column("imdb_id")
        batch_op.drop_column("backdrop_url")
        batch_op.drop_column("tagline")
        batch_op.drop_column("overview")
        batch_op.drop_column("vote_count")
        batch_op.alter_column(
            "poster_url",
            existing_type=sa.Text(),
            type_=sa.String(length=512),
            existing_nullable=True,
        )
