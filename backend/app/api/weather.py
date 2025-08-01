"""Weather-related endpoints."""

from __future__ import annotations

from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.dependencies import get_session
from app.models.frost_record import FrostRecord


router = APIRouter(prefix="/api/weather", tags=["weather"])


@router.get("/frost")
def get_frost_probabilities(
    region: str,
    session: Session = Depends(get_session),
):
    """Return frost probabilities for the next 14 days for *region*.

    Response schema::

        [
          {"date": "YYYY-MM-DD", "probability": 23.1},
          ...
        ]
    """

    today = date.today()
    cutoff = today + timedelta(days=13)

    records = (
        session.query(FrostRecord)
        .filter(
            FrostRecord.region == region,
            FrostRecord.date >= today,
            FrostRecord.date <= cutoff,
        )
        .order_by(FrostRecord.date)
        .all()
    )

    if not records:
        raise HTTPException(status_code=404, detail="No frost data found for region")

    return [
        {"date": rec.date.isoformat(), "probability": rec.probability_pct}
        for rec in records
    ]

