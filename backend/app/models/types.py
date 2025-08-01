"""Lightweight, schema-only Pydantic models used by pure-function services.

These duplicate only the minimal shape required for our offline planner so
that the service code can stay independent from the SQLAlchemy ORM layer.
They purposefully avoid any persistence-specific concerns.
"""

from __future__ import annotations

from typing import Literal, Sequence

from pydantic import BaseModel, Field, NonNegativeInt


class PlantData(BaseModel):
    """Subset of PlantCatalog attributes consumed by the planner."""

    id: str = Field(..., description="Unique plant identifier – UUID or slug.")
    spacing: float = Field(
        ...,
        gt=0,
        description="Recommended distance between plants in inches.",
    )
    incompatible: Sequence[str] | None = Field(
        default_factory=list,
        description="Plant IDs that should *not* be placed adjacent.",
    )


Priority = Literal["low", "med", "high"]


class CropTargetSpec(BaseModel):
    """Lightweight spec mirroring CropTarget ORM but detached from the DB."""

    plant_id: str
    desired_qty_plants: NonNegativeInt
    priority: Priority = "med"

