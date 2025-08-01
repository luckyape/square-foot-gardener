from __future__ import annotations

import uuid

from sqlalchemy import Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class Bed(Base):
    """A raised or ground-level garden bed."""

    __tablename__ = "beds"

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
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    length_ft: Mapped[float] = mapped_column(Float, nullable=False)
    width_ft: Mapped[float] = mapped_column(Float, nullable=False)
    orientation: Mapped[str] = mapped_column(String(20), nullable=True)  # e.g., "N-S"
    lat: Mapped[float] = mapped_column(Float, nullable=True)
    lon: Mapped[float] = mapped_column(Float, nullable=True)

    user: Mapped["User"] = relationship(back_populates="beds")
    cells: Mapped[list["Cell"]] = relationship(
        back_populates="bed",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Bed {self.id} {self.name}>"

