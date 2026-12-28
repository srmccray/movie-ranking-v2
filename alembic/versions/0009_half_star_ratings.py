"""Upgrade library_entries.current_rating and watch_events.rating to half-star floats."""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0009_half_star_ratings"
down_revision: str | Sequence[str] | None = "0008_watchlist_entries"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("library_entries") as batch_op:
        batch_op.drop_constraint("ck_library_entries_current_rating", type_="check")
        batch_op.alter_column(
            "current_rating",
            existing_type=sa.Integer(),
            type_=sa.Float(),
            existing_nullable=False,
        )
        batch_op.create_check_constraint(
            "ck_library_entries_current_rating",
            "current_rating >= 0.5 AND current_rating <= 5.0 "
            "AND (current_rating * 2) = CAST(current_rating * 2 AS INTEGER)",
        )
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.drop_constraint("ck_watch_events_rating", type_="check")
        batch_op.alter_column(
            "rating",
            existing_type=sa.Integer(),
            type_=sa.Float(),
            existing_nullable=False,
        )
        batch_op.create_check_constraint(
            "ck_watch_events_rating",
            "rating >= 0.5 AND rating <= 5.0 AND (rating * 2) = CAST(rating * 2 AS INTEGER)",
        )


def downgrade() -> None:
    with op.batch_alter_table("watch_events") as batch_op:
        batch_op.drop_constraint("ck_watch_events_rating", type_="check")
        batch_op.alter_column(
            "rating",
            existing_type=sa.Float(),
            type_=sa.Integer(),
            existing_nullable=False,
        )
        batch_op.create_check_constraint(
            "ck_watch_events_rating",
            "rating >= 1 AND rating <= 5",
        )
    with op.batch_alter_table("library_entries") as batch_op:
        batch_op.drop_constraint("ck_library_entries_current_rating", type_="check")
        batch_op.alter_column(
            "current_rating",
            existing_type=sa.Float(),
            type_=sa.Integer(),
            existing_nullable=False,
        )
        batch_op.create_check_constraint(
            "ck_library_entries_current_rating",
            "current_rating >= 1 AND current_rating <= 5",
        )
