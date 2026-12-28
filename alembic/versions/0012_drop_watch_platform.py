"""Drop watch_platform column and check constraint from watch_events."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0012_drop_watch_platform"
down_revision: str | Sequence[str] | None = "0011_head_to_head_rankings"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.drop_constraint("ck_watch_events_watch_platform", type_="check")
        batch_op.drop_column("watch_platform")


def downgrade() -> None:
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.add_column(sa.Column("watch_platform", sa.String(length=48), nullable=True))
        batch_op.create_check_constraint(
            "ck_watch_events_watch_platform",
            "watch_platform IS NULL OR "
            "(length(watch_platform) >= 1 AND length(watch_platform) <= 48)",
        )
