from typing import List, Optional
from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    route_id: int = Field(1, ge=1, le=5, description="Numeric route index used by the model, 1-5")
    day_of_week: int = Field(2, ge=0, le=6, description="0=Mon ... 6=Sun")
    weather: int = Field(0, ge=0, le=2, description="0=clear, 1=rain, 2=storm")


class ScheduleRow(BaseModel):
    hour: int
    passengers: float
    buses_required: int
    interval_minutes: float
    status: str


class Stop(BaseModel):
    stop_id: str
    stop_name: str
    lat: float
    lon: float


class RouteQuery(BaseModel):
    source: str
    destination: str


class RouteResult(BaseModel):
    path: List[Stop]
    stop_count: int
    estimated_minutes: int
