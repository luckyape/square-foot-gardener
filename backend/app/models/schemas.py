"""Pydantic models mirroring SQLAlchemy tables for IO validation."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, Field

from .crop_event import CropEventType
from .crop_target import PriorityLevel


# ---------------------------------------------------------------------------
# Shared config
# ---------------------------------------------------------------------------


class ORMBase(BaseModel):
    class Config:
        orm_mode = True


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------


class UserBase(ORMBase):
    email: str


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserOut(UserBase):
    id: uuid.UUID


# ---------------------------------------------------------------------------
# Bed
# ---------------------------------------------------------------------------


class BedBase(ORMBase):
    name: str
    length_ft: float
    width_ft: float
    orientation: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None


class BedCreate(BedBase):
    user_id: uuid.UUID


class BedOut(BedBase):
    id: uuid.UUID


# ---------------------------------------------------------------------------
# Cell
# ---------------------------------------------------------------------------


class CellBase(ORMBase):
    bed_id: uuid.UUID
    index: int


class CellCreate(CellBase):
    pass


class CellOut(CellBase):
    id: uuid.UUID


# ---------------------------------------------------------------------------
# PlantCatalog
# ---------------------------------------------------------------------------


class PlantCatalogBase(ORMBase):
    name: str
    spacing: float
    height_class: Optional[str] = None
    companion_json: Optional[Dict[str, List[str]]] = None


class PlantCatalogCreate(PlantCatalogBase):
    pass


class PlantCatalogOut(PlantCatalogBase):
    id: uuid.UUID


# ---------------------------------------------------------------------------
# PlantAlias
# ---------------------------------------------------------------------------


class PlantAliasBase(ORMBase):
    user_id: uuid.UUID
    plant_id: uuid.UUID
    custom_name: str


class PlantAliasCreate(PlantAliasBase):
    pass


class PlantAliasOut(PlantAliasBase):
    id: uuid.UUID


# ---------------------------------------------------------------------------
# CropTarget
# ---------------------------------------------------------------------------


class CropTargetBase(ORMBase):
    user_id: uuid.UUID
    plant_id: uuid.UUID
    desired_qty_plants: int
    priority: PriorityLevel = PriorityLevel.med


class CropTargetCreate(CropTargetBase):
    pass


class CropTargetOut(CropTargetBase):
    id: uuid.UUID


# ---------------------------------------------------------------------------
# CropEvent
# ---------------------------------------------------------------------------


class CropEventBase(ORMBase):
    cell_id: uuid.UUID
    timestamp: Optional[datetime] = None
    type: CropEventType
    note: Optional[str] = None
    photo_url: Optional[str] = None
    qty: Optional[float] = None
    unit: Optional[str] = None


class CropEventCreate(CropEventBase):
    pass


class CropEventOut(CropEventBase):
    id: uuid.UUID


# ---------------------------------------------------------------------------
# FrostRecord
# ---------------------------------------------------------------------------


class FrostRecordBase(ORMBase):
    date: date
    region: str
    probability_pct: int


class FrostRecordOut(FrostRecordBase):
    pass


# ---------------------------------------------------------------------------
# WeatherObservation
# ---------------------------------------------------------------------------


class WeatherObservationBase(ORMBase):
    date: date
    region: str
    min_temp_c: Optional[float] = None
    max_temp_c: Optional[float] = None
    precip_mm: Optional[float] = None
    source: Optional[str] = None


class WeatherObservationOut(WeatherObservationBase):
    pass


# ---------------------------------------------------------------------------
# WeatherForecast
# ---------------------------------------------------------------------------


class WeatherForecastBase(ORMBase):
    snapshot_ts: datetime
    region: str
    forecast_date: date
    min_temp_c: Optional[float] = None
    max_temp_c: Optional[float] = None
    precip_mm: Optional[float] = None
    source: Optional[str] = None


class WeatherForecastOut(WeatherForecastBase):
    pass
