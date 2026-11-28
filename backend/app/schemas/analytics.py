import uuid
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class DailyAverage(BaseModel):
    date: str  # YYYY-MM-DD
    average_severity: float
    entry_count: int


class PatientAnalyticsResponse(BaseModel):
    patient_id: uuid.UUID
    total_entries: int
    average_severity: Optional[float] = None
    highest_severity: Optional[int] = None
    lowest_severity: Optional[int] = None
    recorded_days_count: int
    most_recent_date: Optional[datetime] = None
    daily_averages: List[DailyAverage]
