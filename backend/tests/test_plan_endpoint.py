from __future__ import annotations

import uuid


from backend.app.models.plant_catalog import PlantCatalog
from backend.app.models.crop_target import CropTarget, PriorityLevel




def _create_user(client):
    resp = client.post("/api/users", json={"email": "planner@example.com", "hashed_password": "pw"})
    assert resp.status_code == 201
    return resp.json()["id"]


def _create_bed(client, user_id: str):
    resp = client.post(
        "/api/beds",
        json={
            "user_id": user_id,
            "name": "Planner Bed",
            "length_ft": 2,
            "width_ft": 2,
        },
    )
    assert resp.status_code == 201
    return resp.json()["id"]


def test_plan_endpoint(client):
    """End-to-end test for GET /beds/{id}/plan."""

    # Arrange ----------------------------------------------------------------
    user_id_str = _create_user(client)
    import uuid as _uuid
    user_id = _uuid.UUID(user_id_str)
    bed_id = _create_bed(client, user_id_str)

    # Direct DB access to add plant catalog + crop targets -------------------
    import backend.app.models.database as db_mod

    session = db_mod.SessionLocal()

    tomato_id = uuid.uuid4()
    lettuce_id = uuid.uuid4()

    session.add_all(
        [
            PlantCatalog(
                id=tomato_id,
                name="Tomato",
                spacing=12,
                height_class="tall",
                companion_json={"incompatible": [str(lettuce_id)]},
            ),
            PlantCatalog(
                id=lettuce_id,
                name="Lettuce",
                spacing=6,
                height_class="short",
                companion_json={},
            ),
        ]
    )
    session.commit()

    session.add_all(
        [
            CropTarget(
                user_id=user_id,
                plant_id=tomato_id,
                desired_qty_plants=2,
                priority=PriorityLevel.high,
            ),
            CropTarget(
                user_id=user_id,
                plant_id=lettuce_id,
                desired_qty_plants=8,
                priority=PriorityLevel.med,
            ),
        ]
    )
    session.commit()
    session.close()

    # Act --------------------------------------------------------------------
    resp = client.get(f"/api/beds/{bed_id}/plan")

    # Assert -----------------------------------------------------------------
    assert resp.status_code == 200
    data = resp.json()
    assert data["bedId"] == bed_id
    assert len(data["cells"]) == 4
    plant_ids = {c["plantId"] for c in data["cells"]}
    assert plant_ids == {str(tomato_id), str(lettuce_id)}
