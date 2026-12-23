"""Add composite watch_events indexes and library/watch CHECK constraints."""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op

revision: str = "0007_indexes_and_checks"
down_revision: str | Sequence[str] | None = "0006_watch_event_watched_with"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "UPDATE watch_events SET watch_format = NULL "
        "WHERE watch_format IS NOT NULL AND watch_format NOT IN ('theater', 'home', 'airplane')"
    )
    op.create_index(
        "ix_watch_events_owner_watched_id",
        "watch_events",
        ["owner_id", "watched_at", "id"],
    )
    op.create_index(
        "ix_watch_events_owner_external_key",
        "watch_events",
        ["owner_id", "external_key"],
    )
    with op.batch_alter_table("library_entries") as batch_op:
        batch_op.create_check_constraint(
            "ck_library_entries_current_rating",
            "current_rating >= 1 AND current_rating <= 5",
        )
        batch_op.create_check_constraint(
            "ck_library_entries_watch_count",
            "watch_count >= 1",
        )
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.create_check_constraint(
            "ck_watch_events_rating",
            "rating >= 1 AND rating <= 5",
        )
        batch_op.create_check_constraint(
            "ck_watch_events_watch_format",
            "watch_format IS NULL OR watch_format IN ('theater', 'home', 'airplane')",
        )


def downgrade() -> None:
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.drop_constraint("ck_watch_events_watch_format", type_="check")
        batch_op.drop_constraint("ck_watch_events_rating", type_="check")
    with op.batch_alter_table("library_entries") as batch_op:
        batch_op.drop_constraint("ck_library_entries_watch_count", type_="check")
        batch_op.drop_constraint("ck_library_entries_current_rating", type_="check")
    op.drop_index("ix_watch_events_owner_external_key", table_name="watch_events")
    op.drop_index("ix_watch_events_owner_watched_id", table_name="watch_events")
