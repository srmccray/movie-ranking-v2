"""Create movies, library_entries, and watch_events tables."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0002_catalog_watch_library"
down_revision: str | Sequence[str] | None = "0001_foundation_webhooks"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "movies",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("tmdb_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("year", sa.Integer(), nullable=True),
        sa.Column("poster_url", sa.String(length=512), nullable=True),
        sa.Column("genre_ids", sa.JSON(), nullable=False),
        sa.Column("release_date", sa.Date(), nullable=True),
        sa.Column("runtime_minutes", sa.Integer(), nullable=True),
        sa.Column("vote_average", sa.Float(), nullable=True),
        sa.Column("original_language", sa.String(length=16), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("tmdb_id", name="uq_movies_tmdb_id"),
    )
    op.create_index("ix_movies_tmdb_id", "movies", ["tmdb_id"], unique=True)

    op.create_table(
        "library_entries",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("owner_id", sa.String(length=128), nullable=False),
        sa.Column(
            "movie_id",
            sa.String(length=36),
            sa.ForeignKey("movies.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("current_rating", sa.Integer(), nullable=False),
        sa.Column("watch_count", sa.Integer(), nullable=False),
        sa.Column("first_watched_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_watched_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("owner_id", "movie_id", name="uq_library_owner_movie"),
    )
    op.create_index("ix_library_entries_owner_id", "library_entries", ["owner_id"])
    op.create_index("ix_library_entries_movie_id", "library_entries", ["movie_id"])

    op.create_table(
        "watch_events",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column(
            "library_entry_id",
            sa.String(length=36),
            sa.ForeignKey("library_entries.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("owner_id", sa.String(length=128), nullable=False),
        sa.Column("watched_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("rating", sa.Integer(), nullable=False),
        sa.Column("source", sa.String(length=32), nullable=False),
        sa.Column("external_key", sa.String(length=128), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("library_entry_id", "external_key", name="uq_watch_entry_external_key"),
    )
    op.create_index("ix_watch_events_library_entry_id", "watch_events", ["library_entry_id"])
    op.create_index("ix_watch_events_owner_id", "watch_events", ["owner_id"])
    op.create_index("ix_watch_events_watched_at", "watch_events", ["watched_at"])


def downgrade() -> None:
    op.drop_index("ix_watch_events_watched_at", table_name="watch_events")
    op.drop_index("ix_watch_events_owner_id", table_name="watch_events")
    op.drop_index("ix_watch_events_library_entry_id", table_name="watch_events")
    op.drop_table("watch_events")

    op.drop_index("ix_library_entries_movie_id", table_name="library_entries")
    op.drop_index("ix_library_entries_owner_id", table_name="library_entries")
    op.drop_table("library_entries")

    op.drop_index("ix_movies_tmdb_id", table_name="movies")
    op.drop_table("movies")
