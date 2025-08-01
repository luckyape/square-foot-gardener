from __future__ import annotations

import uuid
from typing import Optional

from pydantic import BaseModel, Field


class _Config:
    orm_mode = True


class BedBase(BaseModel):
    user_id: uuid.UUID
    name: str
    length_ft: float = Field(..., gt=0)
    width_ft: float = Field(..., gt=0)
    orientation: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None

    class Config(_Config):
        pass


class BedCreate(BedBase):
    pass


class BedUpdate(BaseModel):
    name: Optional[str] = None
    length_ft: Optional[float] = Field(None, gt=0)
    width_ft: Optional[float] = Field(None, gt=0)
    orientation: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None

    class Config(_Config):
        pass


class BedRead(BedBase):
    id: uuid.UUID

