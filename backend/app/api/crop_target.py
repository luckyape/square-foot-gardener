from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session

from app.dependencies import get_session
from app.models.crop_target import CropTarget
from app.schemas.crop_target import CropTargetCreate, CropTargetRead, CropTargetUpdate


router = APIRouter(prefix="/api/crop_targets", tags=["crop_targets"])


@router.post("", response_model=CropTargetRead, status_code=status.HTTP_201_CREATED)
def create_crop_target(
    payload: CropTargetCreate, session: Session = Depends(get_session)
) -> CropTarget:
    target = CropTarget(**payload.dict())
    session.add(target)
    session.commit()
    session.refresh(target)
    return target


@router.get("/{target_id}", response_model=CropTargetRead)
def read_crop_target(target_id: uuid.UUID, session: Session = Depends(get_session)) -> CropTarget:
    target = session.get(CropTarget, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Crop target not found")
    return target


@router.patch("/{target_id}", response_model=CropTargetRead)
def update_crop_target(
    target_id: uuid.UUID,
    payload: CropTargetUpdate,
    session: Session = Depends(get_session),
) -> CropTarget:
    target = session.get(CropTarget, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Crop target not found")

    for field, value in payload.dict(exclude_unset=True).items():
        setattr(target, field, value)

    session.add(target)
    session.commit()
    session.refresh(target)
    return target


@router.delete("/{target_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_crop_target(target_id: uuid.UUID, session: Session = Depends(get_session)) -> Response:
    target = session.get(CropTarget, target_id)
    if not target:
        raise HTTPException(status_code=404, detail="Crop target not found")
    session.delete(target)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

