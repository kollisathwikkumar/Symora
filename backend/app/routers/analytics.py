import uuid
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.dependencies.database import get_db
from app.schemas.analytics import PatientAnalyticsResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/patients", tags=["Analytics"])


@router.get("/{patient_id}/analytics", response_model=PatientAnalyticsResponse)
def get_patient_analytics(
    patient_id: uuid.UUID,
    days: int = Query(default=30, ge=1, le=365, description="Number of days to analyze"),
    db: Session = Depends(get_db)
):
    """
    Calculate symptom analytics and 30-day severity trend data for a specific patient.
    """
    return AnalyticsService.get_patient_analytics(db, patient_id, days=days)
