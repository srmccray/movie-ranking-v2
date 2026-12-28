"""Add watch_platform, standout_aspects, and has_exact_date to watch_events."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0010_watch_platform_aspects"
down_revision: str | Sequence[str] | None = "0009_half_star_ratings"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.add_column(sa.Column("watch_platform", sa.String(length=48), nullable=True))
        batch_op.add_column(
            sa.Column(
                "standout_aspects",
                sa.JSON(),
                nullable=False,
                server_default=sa.text("'[]'"),
            )
        )
        batch_op.add_column(
            sa.Column(
                "has_exact_date",
                sa.Boolean(),
                nullable=False,
                server_default=sa.true(),
            )
        )
        batch_op.create_check_constraint(
            "ck_watch_events_watch_platform",
            "watch_platform IS NULL OR "
            "(length(watch_platform) >= 1 AND length(watch_platform) <= 48)",
        )


def downgrade() -> None:
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.drop_constraint("ck_watch_events_watch_platform", type_="check")
        batch_op.drop_column("has_exact_date")
        batch_op.drop_column("standout_aspects")
        batch_op.drop_column("watch_platform")
