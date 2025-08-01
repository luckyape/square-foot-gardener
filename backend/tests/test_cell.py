from __future__ import annotations


def _create_user(client):
    resp = client.post(
        "/api/users", json={"email": "cell@example.com", "hashed_password": "pw"}
    )
    return resp.json()["id"]


def _create_bed(client, user_id):
    resp = client.post(
        "/api/beds",
        json={
            "user_id": user_id,
            "name": "Cell Bed",
            "length_ft": 4.0,
            "width_ft": 4.0,
        },
    )
    return resp.json()["id"]


def test_cell_crud_roundtrip(client):
    user_id = _create_user(client)
    bed_id = _create_bed(client, user_id)

    cell_payload = {"bed_id": bed_id, "index": 0}

    # Create
    r = client.post("/api/cells", json=cell_payload)
    assert r.status_code == 201
    cell_id = r.json()["id"]

    # Read
    r = client.get(f"/api/cells/{cell_id}")
    assert r.status_code == 200
    assert r.json()["bed_id"] == bed_id

    # Delete
    r = client.delete(f"/api/cells/{cell_id}")
    assert r.status_code == 204

