import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from app.dependencies.database import get_db
from app.config import settings
from app.schemas.symptom import SymptomCreate, SymptomCreateResponse, SymptomResponse
from app.schemas.analytics import PatientAnalyticsResponse
from app.services.symptom_service import SymptomService
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/symptoms", tags=["Symptoms"])


@router.get("", response_model=List[SymptomResponse])
def get_symptoms(
    patient_id: Optional[uuid.UUID] = Query(None, description="Optional patient ID filter"),
    limit: Optional[int] = Query(None, ge=1, le=1000, description="Maximum number of symptom records to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    order: str = Query("asc", pattern="^(asc|desc)$", description="Sort order: 'asc' (oldest first) or 'desc' (newest first)"),
    db: Session = Depends(get_db)
):
    """
    Retrieve symptom entries with optional patient_id filter and limit/offset pagination.
    Supports:
    - GET /api/symptoms?patient_id=<uuid>
    - GET /api/symptoms?patient_id=<uuid>&limit=10&offset=0
    - GET /api/symptoms?limit=20&offset=10
    """
    order_asc = order.lower() == "asc"
    return SymptomService.get_symptoms(
        db=db,
        patient_id=patient_id,
        order_asc=order_asc,
        limit=limit,
        offset=offset
    )


@router.post("", response_model=SymptomCreateResponse, status_code=status.HTTP_201_CREATED)
def create_symptom(
    symptom_in: SymptomCreate,
    db: Session = Depends(get_db)
):
    """
    Create and record a new symptom entry.
    Validates input, assigns client-specified timestamp (or server UTC timestamp if omitted),
    and persists record in database.
    """
    symptom = SymptomService.create_symptom(db, symptom_in)
    return SymptomCreateResponse(
        success=True,
        message="Symptom recorded successfully",
        data=SymptomResponse.model_validate(symptom)
    )


@router.get("/trends", response_model=PatientAnalyticsResponse)
def get_symptoms_trends(
    patient_id: Optional[uuid.UUID] = Query(None, description="Patient ID to analyze trends for"),
    days: int = Query(default=30, ge=1, le=365, description="Number of days to analyze"),
    db: Session = Depends(get_db)
):
    """
    Calculate symptom trend data under symptoms endpoint (?patient_id=...).
    """
    target_id = patient_id or uuid.UUID(settings.DEFAULT_PATIENT_ID)
    return AnalyticsService.get_patient_analytics(db, target_id, days=days)
