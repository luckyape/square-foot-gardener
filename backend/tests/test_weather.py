from __future__ import annotations

from datetime import date, timedelta


from backend.app.models.frost_record import FrostRecord


def test_get_frost(client):
    # Populate frost records for region "ON" for next 7 days
    import backend.app.models.database as db_mod

    session = db_mod.SessionLocal()
    today = date.today()
    records = [
        FrostRecord(date=today + timedelta(days=i), region="ON", probability_pct=5.0 + i)
        for i in range(7)
    ]
    session.add_all(records)
    session.commit()
    session.close()

    resp = client.get("/api/weather/frost", params={"region": "ON"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 7
    assert data[0]["date"] == today.isoformat()
    assert data[-1]["probability"] == 5.0 + 6

