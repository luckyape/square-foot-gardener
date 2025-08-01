from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session

from app.dependencies import get_session
from app.models.bed import Bed
from app.schemas.bed import BedCreate, BedRead, BedUpdate

from app.models.crop_target import CropTarget
from app.models.plant_catalog import PlantCatalog
from app.services.sfg_planner import generate_layout, OverSubscriptionError, CompanionConflictError
from app.models.types import CropTargetSpec, PlantData


router = APIRouter(prefix="/api/beds", tags=["beds"])


@router.post("", response_model=BedRead, status_code=status.HTTP_201_CREATED)
def create_bed(payload: BedCreate, session: Session = Depends(get_session)) -> Bed:
    bed = Bed(**payload.dict())
    session.add(bed)
    session.commit()
    session.refresh(bed)
    return bed


@router.get("/{bed_id}", response_model=BedRead)
def read_bed(bed_id: uuid.UUID, session: Session = Depends(get_session)) -> Bed:
    bed = session.get(Bed, bed_id)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")
    return bed


@router.patch("/{bed_id}", response_model=BedRead)
def update_bed(
    bed_id: uuid.UUID,
    payload: BedUpdate,
    session: Session = Depends(get_session),
) -> Bed:
    bed = session.get(Bed, bed_id)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")

    for field, value in payload.dict(exclude_unset=True).items():
        setattr(bed, field, value)

    session.add(bed)
    session.commit()
    session.refresh(bed)
    return bed


@router.delete("/{bed_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bed(bed_id: uuid.UUID, session: Session = Depends(get_session)) -> Response:
    bed = session.get(Bed, bed_id)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")
    session.delete(bed)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Planning endpoint
# ---------------------------------------------------------------------------


@router.get("/{bed_id}/plan")
def plan_bed(
    bed_id: uuid.UUID,
    session: Session = Depends(get_session),
):
    """Return a generated square-foot layout for **bed_id**.

    The response schema is intentionally minimal for the MVP::

        {
          "bedId": "…",
          "cells": [{"index": 0, "plantId": "tomato"}, …]
        }
    """

    bed = session.get(Bed, bed_id)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")

    # Gather all crop targets for this bed's owner.
    targets_orm = (
        session.query(CropTarget)
        .filter(CropTarget.user_id == bed.user_id)
        .order_by(CropTarget.id)
        .all()
    )
    if not targets_orm:
        raise HTTPException(status_code=400, detail="No crop targets for user")

    # Convert to lightweight specs expected by planner.
    targets = [
        CropTargetSpec(
            plant_id=str(t.plant_id),
            desired_qty_plants=t.desired_qty_plants,
            priority=t.priority.value,
        )
        for t in targets_orm
    ]

    # Plant catalog lookup.
    plant_ids = {t.plant_id for t in targets_orm}
    catalog_records = (
        session.query(PlantCatalog).filter(PlantCatalog.id.in_(plant_ids)).all()
    )
    catalog_map: dict[str, PlantData] = {}
    for rec in catalog_records:
        incompatible = (rec.companion_json or {}).get("incompatible", [])
        catalog_map[str(rec.id)] = PlantData(
            id=str(rec.id),
            spacing=rec.spacing,
            incompatible=incompatible,
        )

    try:
        layout = generate_layout(
            length_ft=int(round(bed.length_ft)),
            width_ft=int(round(bed.width_ft)),
            targets=targets,
            catalog=catalog_map,
        )
    except OverSubscriptionError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except CompanionConflictError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return {
        "bedId": str(bed.id),
        "cells": [{"index": idx, "plantId": pid} for idx, pid in sorted(layout.items())],
    }
