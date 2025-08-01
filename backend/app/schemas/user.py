from __future__ import annotations

import uuid

from pydantic import BaseModel, Field


class _Config:
    orm_mode = True


class UserBase(BaseModel):
    email: str = Field(..., example="user@example.com")
    hashed_password: str = Field(..., min_length=1)

    class Config(_Config):
        pass


class UserCreate(UserBase):
    pass


class UserRead(UserBase):
    id: uuid.UUID

