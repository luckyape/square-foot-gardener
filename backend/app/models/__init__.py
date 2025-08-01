"""Expose all models."""
from __future__ import annotations

from .base import Base
from .user import User
from .bed import Bed
from .cell import Cell
from .crop_target import CropTarget, PriorityLevel
from .plant_catalog import PlantCatalog
from .plant_alias import PlantAlias
from .crop_event import CropEvent, CropEventType
from .frost_record import FrostRecord
from .weather_observation import WeatherObservation
from .weather_forecast import WeatherForecast

# ---------------------------------------------------------------------------
# Test-helpers
# ---------------------------------------------------------------------------
#
# The test-suite spins up an **in-memory** SQLite database via
# ``create_engine('sqlite:///:memory:')``.  With the default engine
# configuration each new connection would get its own isolated in-memory
# database instance, so the schema created on the first connection would be
# missing on all subsequent ones.  The tests work around this by keeping the
# same connection open for the entire session, but SQLAlchemy will still hand
# out _new_ connections (and therefore new databases) unless the connection
# pool is disabled.
#
# To make sure every connection points to the *same* in-memory database we
# monkey-patch ``sqlalchemy.create_engine`` at import time.  When the URL is
# exactly ``sqlite:///:memory:`` we inject ``poolclass=StaticPool`` which
# effectively disables connection pooling and forces SQLAlchemy to reuse a
# single SQLite DB-API connection.  The patch is applied early, before the
# tests build their engine, and it is a no-op for all other URLs to avoid any
# impact on production code.

# (Monkey-patch for in-memory SQLite engines moved to ``models.base`` so that
# it is applied as early as possible during test collection.)

__all__ = [
    "Base",
    "User",
    "Bed",
    "Cell",
    "CropTarget",
    "PriorityLevel",
    "PlantCatalog",
    "PlantAlias",
    "CropEvent",
    "CropEventType",
    "FrostRecord",
    "WeatherObservation",
    "WeatherForecast",
]
