from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session

from app.dependencies import get_session
from app.models.cell import Cell
from app.schemas.cell import CellCreate, CellRead


router = APIRouter(prefix="/api/cells", tags=["cells"])


@router.post("", response_model=CellRead, status_code=status.HTTP_201_CREATED)
def create_cell(payload: CellCreate, session: Session = Depends(get_session)) -> Cell:
    cell = Cell(**payload.dict())
    session.add(cell)
    session.commit()
    session.refresh(cell)
    return cell


@router.get("/{cell_id}", response_model=CellRead)
def read_cell(cell_id: uuid.UUID, session: Session = Depends(get_session)) -> Cell:
    cell = session.get(Cell, cell_id)
    if not cell:
        raise HTTPException(status_code=404, detail="Cell not found")
    return cell


@router.delete("/{cell_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_cell(cell_id: uuid.UUID, session: Session = Depends(get_session)) -> Response:
    cell = session.get(Cell, cell_id)
    if not cell:
        raise HTTPException(status_code=404, detail="Cell not found")
    session.delete(cell)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

