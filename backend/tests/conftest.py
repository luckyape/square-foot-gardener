from __future__ import annotations

# Import all models to ensure they are registered with Base
from backend.app.models.base import Base
from backend.app.models.user import User
from backend.app.models.bed import Bed
from backend.app.models.cell import Cell
from backend.app.models.crop_target import CropTarget
from backend.app.models.plant_catalog import PlantCatalog
from backend.app.models.plant_alias import PlantAlias
from backend.app.models.crop_event import CropEvent
from backend.app.models.frost_record import FrostRecord
from backend.app.models.weather_observation import WeatherObservation
from backend.app.models.weather_forecast import WeatherForecast

from backend.app.dependencies import get_session

import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import sessionmaker

from backend.app.main import create_app



# Create a single engine and connection for all tests


@pytest.fixture(scope="session")
def db_connection_and_sessionmaker():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    connection = engine.connect()
    from backend.app.models.base import Base
    Base.metadata.create_all(connection)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=connection, future=True)
    yield connection, SessionLocal
    Base.metadata.drop_all(connection)
    connection.close()





# Remove TestingSessionLocal fixture, not needed







@pytest.fixture()
def db_session(db_connection_and_sessionmaker):
    connection, SessionLocal = db_connection_and_sessionmaker
    # Ensure tables exist for every test
    Base.metadata.create_all(connection)
    transaction = connection.begin_nested()  # Use SAVEPOINT for per-test isolation
    session = SessionLocal()
    yield session
    session.close()
    transaction.rollback()


@pytest.fixture()
def client(db_connection_and_sessionmaker):
    connection, SessionLocal = db_connection_and_sessionmaker
    # Monkeypatch SessionLocal and engine in app.models.database
    import backend.app.models.database as db_mod
    db_mod.engine = connection.engine
    db_mod.SessionLocal = SessionLocal

    # Ensure tables are created before app is used
    Base.metadata.create_all(connection)
    app = create_app()

    # Dependency override uses the shared sessionmaker
    def _get_test_session():
        session = SessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_session] = _get_test_session

    with TestClient(app) as c:
        yield c
