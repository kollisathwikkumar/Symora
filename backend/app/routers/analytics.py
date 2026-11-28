import uuid
from typing import Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.auth import get_current_user, verify_patient_access, AuthenticatedUser
from app.schemas.analytics import PatientAnalyticsResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/patients", tags=["Analytics"])
direct_router = APIRouter(tags=["Analytics"])


@router.get("/{patient_id}/analytics", response_model=PatientAnalyticsResponse)
@router.get("/{patient_id}/trends", response_model=PatientAnalyticsResponse)
def get_patient_analytics(
    patient_id: uuid.UUID,
    days: int = Query(default=30, ge=1, le=365, description="Number of days to analyze"),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Calculate symptom analytics and 30-day severity trend data for an authorized patient.
    """
    verify_patient_access(patient_id, current_user)
    return AnalyticsService.get_patient_analytics(db, patient_id, days=days)


@direct_router.get("/analytics", response_model=PatientAnalyticsResponse)
@direct_router.get("/trends", response_model=PatientAnalyticsResponse)
def get_analytics_by_query(
    patient_id: Optional[uuid.UUID] = Query(None, description="Patient ID to analyze"),
    days: int = Query(default=30, ge=1, le=365, description="Number of days to analyze"),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Calculate symptom analytics and trend data, supporting query parameter ?patient_id=...
    Enforces authorization check on target patient ID.
    """
    target_id = patient_id or current_user.patient_id or uuid.UUID(settings.DEFAULT_PATIENT_ID)
    verify_patient_access(target_id, current_user)
    return AnalyticsService.get_patient_analytics(db, target_id, days=days)
