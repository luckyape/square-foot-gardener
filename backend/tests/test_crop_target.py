from __future__ import annotations

import uuid

import pytest

from backend.app.models.plant_catalog import PlantCatalog


def _create_user(client):
    resp = client.post(
        "/api/users", json={"email": "target@example.com", "hashed_password": "pw"}
    )
    return resp.json()["id"]


@pytest.fixture()
def plant_id(db_session) -> uuid.UUID:
    plant = PlantCatalog(name="Lettuce", spacing=6.0)
    db_session.add(plant)
    db_session.commit()
    return plant.id


def test_crop_target_crud_roundtrip(client, plant_id):
    user_id = _create_user(client)

    payload = {
        "user_id": user_id,
        "plant_id": str(plant_id),
        "desired_qty_plants": 10,
    }

    # Create
    r = client.post("/api/crop_targets", json=payload)
    assert r.status_code == 201
    target_id = r.json()["id"]

    # Read
    r = client.get(f"/api/crop_targets/{target_id}")
    assert r.status_code == 200
    assert r.json()["desired_qty_plants"] == 10

    # Update
    r = client.patch(
        f"/api/crop_targets/{target_id}",
        json={"desired_qty_plants": 20},
    )
    assert r.status_code == 200
    assert r.json()["desired_qty_plants"] == 20

    # Delete
    r = client.delete(f"/api/crop_targets/{target_id}")
    assert r.status_code == 204

