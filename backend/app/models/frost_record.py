from __future__ import annotations

from datetime import date

from sqlalchemy import Date, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class FrostRecord(Base):
    """Historical frost probability data for a region on a given date."""

    __tablename__ = "frost_records"

    date: Mapped[date] = mapped_column(Date, primary_key=True)
    region: Mapped[str] = mapped_column(String(100), primary_key=True)
    probability_pct: Mapped[int] = mapped_column(Integer, nullable=False)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<FrostRecord {self.region} {self.date} {self.probability_pct}%>"

