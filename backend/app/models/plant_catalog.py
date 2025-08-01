from __future__ import annotations

import uuid

from sqlalchemy import JSON, Float, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class PlantCatalog(Base):
    """Authoritative list of known plants."""

    __tablename__ = "plant_catalog"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    spacing: Mapped[float] = mapped_column(Float, nullable=False)  # inches
    height_class: Mapped[str] = mapped_column(String(50), nullable=True)
    companion_json: Mapped[dict[str, list[str]] | None] = mapped_column(JSON, nullable=True)

    crop_targets: Mapped[list["CropTarget"]] = relationship(back_populates="plant")
    plant_aliases: Mapped[list["PlantAlias"]] = relationship(back_populates="plant")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<PlantCatalog {self.id} {self.name}>"

