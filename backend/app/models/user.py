from uuid import uuid4
from typing import List
from sqlalchemy import Column, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


class User(Base):
    """Application user."""

    __tablename__ = "users"

    id: Mapped[UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid4
    )
    email: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String, nullable=False)

    # One‑to‑many: a user owns many beds
    beds: Mapped[List["Bed"]] = relationship(
        "Bed",
        back_populates="user",
        cascade="all, delete",
    )

    # Desired crops the user wants to grow (planning stage)
    crop_targets: Mapped[List["CropTarget"]] = relationship(
        "CropTarget",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    # User-specific plant aliases
    plant_aliases: Mapped[List["PlantAlias"]] = relationship(
        "PlantAlias",
        back_populates="user",
        cascade="all, delete-orphan",
    )
