"""Add watched_with JSON column to watch_events."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0006_watch_event_watched_with"
down_revision: str | Sequence[str] | None = "0005_streamline_watch_formats"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "watch_events",
        sa.Column(
            "watched_with",
            sa.JSON(),
            nullable=False,
            server_default=sa.text("'[]'"),
        ),
    )


def downgrade() -> None:
    op.drop_column("watch_events", "watched_with")
