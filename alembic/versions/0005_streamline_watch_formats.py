"""Streamline watch_format values to theater, home, or airplane."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0005_streamline_watch_formats"
down_revision: str | Sequence[str] | None = "0004_watch_enrichment"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        sa.text("UPDATE watch_events SET watch_format = 'theater' WHERE watch_format = 'imax'")
    )
    op.execute(
        sa.text("UPDATE watch_events SET watch_format = 'home' WHERE watch_format = 'streaming'")
    )


def downgrade() -> None:
    pass
