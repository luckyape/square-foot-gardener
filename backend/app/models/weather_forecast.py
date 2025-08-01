from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Date, DateTime, Float, String
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class WeatherForecast(Base):
    """Forecasted weather metrics captured at a snapshot time for a future date."""

    __tablename__ = "weather_forecasts"

    snapshot_ts: Mapped[datetime] = mapped_column(DateTime, primary_key=True)
    region: Mapped[str] = mapped_column(String(100), primary_key=True)
    forecast_date: Mapped[date] = mapped_column(Date, primary_key=True)
    min_temp_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    max_temp_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    precip_mm: Mapped[float | None] = mapped_column(Float, nullable=True)
    source: Mapped[str | None] = mapped_column(String(100), nullable=True)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<WeatherFcst {self.region} {self.forecast_date}>"

