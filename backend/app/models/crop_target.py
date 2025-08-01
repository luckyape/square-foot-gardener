from __future__ import annotations

import enum
import uuid

from sqlalchemy import Enum, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class PriorityLevel(str, enum.Enum):
    low = "low"
    med = "med"
    high = "high"


class CropTarget(Base):
    """Represents a user's desire to grow a certain quantity of a plant."""

    __tablename__ = "crop_targets"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    plant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("plant_catalog.id", ondelete="RESTRICT"),
        nullable=False,
    )
    desired_qty_plants: Mapped[int] = mapped_column(Integer, nullable=False)
    priority: Mapped[PriorityLevel] = mapped_column(
        Enum(PriorityLevel, name="priority_level"),
        nullable=False,
        default=PriorityLevel.med,
    )

    user: Mapped["User"] = relationship(back_populates="crop_targets")
    plant: Mapped["PlantCatalog"] = relationship(back_populates="crop_targets")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<CropTarget {self.id} plant={self.plant_id} qty={self.desired_qty_plants}>"

