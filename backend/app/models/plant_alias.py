from __future__ import annotations

import uuid

from sqlalchemy import ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class PlantAlias(Base):
    """A user-specific custom alias for a plant."""

    __tablename__ = "plant_aliases"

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
        ForeignKey("plant_catalog.id", ondelete="CASCADE"),
        nullable=False,
    )
    custom_name: Mapped[str] = mapped_column(String(100), nullable=False)

    user: Mapped["User"] = relationship(back_populates="plant_aliases")
    plant: Mapped["PlantCatalog"] = relationship(back_populates="plant_aliases")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<PlantAlias {self.id} {self.custom_name}>"

