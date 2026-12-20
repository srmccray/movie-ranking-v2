"""Signed identity-service lifecycle webhooks and idempotent owner purge."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Request, status
from identity_client import WebhookVerificationError, verify_webhook_signature
from sqlalchemy import DateTime, String, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Mapped, mapped_column

from core.config import Settings
from core.database import Base, get_db_session
from core.errors import UnauthorizedProblem
from core.owner import OwnerId

OwnerPurgeHandler = Callable[[AsyncSession, OwnerId], Awaitable[int]]


class ProcessedWebhookEventModel(Base):
    """Deduplication log for verified identity-service lifecycle webhooks."""

    __tablename__ = "processed_webhook_events"

    event_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


def build_webhook_router(settings: Settings) -> APIRouter:
    """Create the signed webhook receiver router."""
    router = APIRouter(prefix="/api/v1/webhooks", tags=["webhooks"])

    @router.post("/identity", status_code=status.HTTP_200_OK)
    async def receive_identity_webhook(
        request: Request,
        session: AsyncSession = Depends(get_db_session),
    ) -> dict[str, object]:
        raw_body = await request.body()
        signature = request.headers.get("X-Identity-Signature", "")
        try:
            event = verify_webhook_signature(
                settings.identity_webhook_secret,
                raw_body,
                signature,
            )
        except WebhookVerificationError as exc:
            raise UnauthorizedProblem(f"Invalid webhook signature: {exc}") from exc

        existing = await session.scalar(
            select(ProcessedWebhookEventModel).where(
                ProcessedWebhookEventModel.event_id == event.event_id
            )
        )
        if existing is not None:
            return {
                "received": event.event_type,
                "event_id": event.event_id,
                "duplicate": True,
                "purged_rows": 0,
            }

        session.add(
            ProcessedWebhookEventModel(
                event_id=event.event_id,
                event_type=event.event_type,
                received_at=datetime.now(UTC),
            )
        )

        purged_rows = 0
        if event.event_type == "user.deleted":
            raw_user_id = str(event.data.get("user_id") or "").strip()
            if raw_user_id:
                owner_id = OwnerId(raw_user_id)
                handlers: list[OwnerPurgeHandler] = getattr(request.app.state, "purge_handlers", [])
                for handler in handlers:
                    purged_rows += await handler(session, owner_id)

        await session.commit()
        return {
            "received": event.event_type,
            "event_id": event.event_id,
            "duplicate": False,
            "purged_rows": purged_rows,
        }

    return router
