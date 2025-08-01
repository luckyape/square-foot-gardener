from __future__ import annotations

import uuid
from typing import Optional

from pydantic import BaseModel, Field

from app.models.crop_target import PriorityLevel


class _Config:
    orm_mode = True


class CropTargetBase(BaseModel):
    user_id: uuid.UUID
    plant_id: uuid.UUID
    desired_qty_plants: int = Field(..., gt=0)
    priority: PriorityLevel = PriorityLevel.med

    class Config(_Config):
        pass


class CropTargetCreate(CropTargetBase):
    pass


class CropTargetUpdate(BaseModel):
    desired_qty_plants: Optional[int] = Field(None, gt=0)
    priority: Optional[PriorityLevel] = None

    class Config(_Config):
        pass


class CropTargetRead(CropTargetBase):
    id: uuid.UUID

