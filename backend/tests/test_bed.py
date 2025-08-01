from __future__ import annotations


def test_bed_crud_roundtrip(client):
    # Need a user first
    user_resp = client.post(
        "/api/users", json={"email": "bob@example.com", "hashed_password": "pw"}
    )
    user_id = user_resp.json()["id"]

    bed_payload = {
        "user_id": user_id,
        "name": "Veggie Bed",
        "length_ft": 4.0,
        "width_ft": 8.0,
        "orientation": "N-S",
    }

    # Create
    r = client.post("/api/beds", json=bed_payload)
    assert r.status_code == 201
    bed_id = r.json()["id"]

    # Read
    r = client.get(f"/api/beds/{bed_id}")
    assert r.status_code == 200
    assert r.json()["name"] == bed_payload["name"]

    # Delete
    r = client.delete(f"/api/beds/{bed_id}")
    assert r.status_code == 204

