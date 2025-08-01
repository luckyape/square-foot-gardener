from __future__ import annotations

import uuid

from pydantic import BaseModel, Field


class _Config:
    orm_mode = True


class CellBase(BaseModel):
    bed_id: uuid.UUID
    index: int = Field(..., ge=0)

    class Config(_Config):
        pass


class CellCreate(CellBase):
    pass


class CellRead(CellBase):
    id: uuid.UUID

