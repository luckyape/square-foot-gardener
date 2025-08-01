from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import Enum, Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class CropEventType(str, enum.Enum):
    plant = "plant"
    note = "note"
    harvest = "harvest"


class CropEvent(Base):
    """An event that happened within a cell (planting, harvesting, etc.)."""

    __tablename__ = "crop_events"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    cell_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cells.id", ondelete="CASCADE"),
        nullable=False,
    )
    timestamp: Mapped[datetime] = mapped_column(default=datetime.utcnow, nullable=False)
    type: Mapped[CropEventType] = mapped_column(Enum(CropEventType, name="crop_event_type"), nullable=False)
    note: Mapped[str | None] = mapped_column(String(500), nullable=True)
    photo_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    qty: Mapped[float | None] = mapped_column(Float, nullable=True)
    unit: Mapped[str | None] = mapped_column(String(50), nullable=True)

    cell: Mapped["Cell"] = relationship(back_populates="crop_events")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<CropEvent {self.id} type={self.type}>"

