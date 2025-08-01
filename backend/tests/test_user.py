from __future__ import annotations


def test_user_crud_roundtrip(client):
    # Create
    payload = {"email": "alice@example.com", "hashed_password": "secret"}
    r = client.post("/api/users", json=payload)
    assert r.status_code == 201
    user_id = r.json()["id"]

    # Read
    r = client.get(f"/api/users/{user_id}")
    assert r.status_code == 200
    assert r.json()["email"] == payload["email"]

    # Delete
    r = client.delete(f"/api/users/{user_id}")
    assert r.status_code == 204

