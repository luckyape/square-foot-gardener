"""Basic happy-path tests to ensure models can be persisted and retrieved."""

from __future__ import annotations

import uuid
from datetime import date, datetime

import pytest
from sqlalchemy.orm import Session

from backend.app.models import (
    Base,
    Bed,
    Cell,
    CropEvent,
    CropEventType,
    CropTarget,
    FrostRecord,
    PlantAlias,
    PlantCatalog,
    PriorityLevel,
    User,
    WeatherForecast,
    WeatherObservation,
)


pytestmark = pytest.mark.usefixtures("db_session")


def test_user_model(db_session: Session) -> None:
    user = User(email="test@example.com", hashed_password="hashed")
    db_session.add(user)
    db_session.commit()

    assert db_session.get(User, user.id).email == "test@example.com"


def test_bed_model(db_session: Session) -> None:
    user = User(email="bed@example.com", hashed_password="pw")
    bed = Bed(user=user, name="Front Yard", length_ft=4.0, width_ft=8.0, orientation="N-S")
    db_session.add(bed)
    db_session.commit()

    retrieved = db_session.get(Bed, bed.id)
    assert retrieved is not None and retrieved.user_id == user.id


def test_cell_model(db_session: Session) -> None:
    user = User(email="cell1@example.com", hashed_password="pw")
    bed = Bed(user=user, name="Back Yard", length_ft=4.0, width_ft=4.0)
    cell = Cell(bed=bed, index=0)
    db_session.add(cell)
    db_session.commit()

    assert db_session.get(Cell, cell.id).bed_id == bed.id


def test_plant_catalog_model(db_session: Session) -> None:
    plant = PlantCatalog(name="Carrot", spacing=3.0, height_class="low")
    db_session.add(plant)
    db_session.commit()

    assert db_session.get(PlantCatalog, plant.id).name == "Carrot"


def test_crop_target_model(db_session: Session) -> None:
    user = User(email="target@example.com", hashed_password="pw")
    plant = PlantCatalog(name="Lettuce", spacing=6.0)
    target = CropTarget(user=user, plant=plant, desired_qty_plants=16, priority=PriorityLevel.high)
    db_session.add(target)
    db_session.commit()
    assert db_session.get(CropTarget, target.id).priority == PriorityLevel.high

    assert db_session.get(CropTarget, target.id).priority == PriorityLevel.high


def test_plant_alias_model(db_session: Session) -> None:
    user = User(email="alias@example.com", hashed_password="pw")
    plant = PlantCatalog(name="Tomato", spacing=18.0)
    alias = PlantAlias(user=user, plant=plant, custom_name="Big Red")
    db_session.add(alias)
    db_session.commit()

    assert db_session.get(PlantAlias, alias.id).custom_name == "Big Red"


def test_crop_event_model(db_session: Session) -> None:
    user = User(email="event@example.com", hashed_password="pw")
    bed = Bed(user=user, name="Side Bed", length_ft=4.0, width_ft=8.0)
    cell = Cell(bed=bed, index=1)
    event = CropEvent(cell=cell, type=CropEventType.plant, qty=4, unit="seeds")
    db_session.add(event)
    db_session.commit()

    assert db_session.get(CropEvent, event.id).type == CropEventType.plant


def test_frost_record_model(db_session: Session) -> None:
    record = FrostRecord(date=date(2023, 5, 15), region="ON-17", probability_pct=10)
    db_session.add(record)
    db_session.commit()

    key = {"date": record.date, "region": record.region}
    assert db_session.get(FrostRecord, key).probability_pct == 10


def test_weather_observation_model(db_session: Session) -> None:
    obs = WeatherObservation(date=date.today(), region="BC-01", min_temp_c=5.4, max_temp_c=12.8)
    db_session.add(obs)
    db_session.commit()

    key = {"date": obs.date, "region": obs.region}
    assert db_session.get(WeatherObservation, key).max_temp_c == 12.8


def test_weather_forecast_model(db_session: Session) -> None:
    fcst = WeatherForecast(
        snapshot_ts=datetime.utcnow(),
        region="MB-12",
        forecast_date=date.today(),
        min_temp_c=-1.0,
        max_temp_c=7.5,
    )
    db_session.add(fcst)
    db_session.commit()

    key = {
        "snapshot_ts": fcst.snapshot_ts,
        "region": fcst.region,
        "forecast_date": fcst.forecast_date,
    }
    assert db_session.get(WeatherForecast, key).min_temp_c == -1.0

