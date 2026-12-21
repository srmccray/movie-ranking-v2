"""Add low-friction watch enrichment, tags, and favorites columns."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0004_watch_enrichment"
down_revision: str | Sequence[str] | None = "0003_rich_movie_metadata"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.add_column(sa.Column("notes", sa.String(length=1000), nullable=True))
        batch_op.add_column(
            sa.Column(
                "would_not_rewatch",
                sa.Boolean(),
                nullable=False,
                server_default=sa.false(),
            )
        )
        batch_op.add_column(sa.Column("watch_format", sa.String(length=24), nullable=True))

    with op.batch_alter_table("library_entries") as batch_op:
        batch_op.add_column(
            sa.Column(
                "is_favorite",
                sa.Boolean(),
                nullable=False,
                server_default=sa.false(),
            )
        )
        batch_op.add_column(
            sa.Column("tags", sa.JSON(), nullable=False, server_default=sa.text("'[]'"))
        )


def downgrade() -> None:
    with op.batch_alter_table("library_entries") as batch_op:
        batch_op.drop_column("tags")
        batch_op.drop_column("is_favorite")

    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.drop_column("watch_format")
        batch_op.drop_column("would_not_rewatch")
        batch_op.drop_column("notes")
