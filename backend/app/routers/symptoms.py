import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.auth import get_current_user, verify_patient_access, AuthenticatedUser
from app.schemas.symptom import SymptomCreate, SymptomCreateResponse, SymptomResponse
from app.schemas.symptom_update import (
    SymptomUpdateCreate,
    SymptomUpdateCreateResponse,
    SymptomUpdateResponse,
)
from app.schemas.analytics import PatientAnalyticsResponse
from app.services.symptom_service import SymptomService
from app.routers.analytics import get_analytics_by_query

router = APIRouter(prefix="/symptoms", tags=["Symptoms"])


@router.get("", response_model=List[SymptomResponse])
def get_symptoms(
    patient_id: Optional[uuid.UUID] = Query(None, description="Patient ID filter (required for tenant isolation)"),
    limit: Optional[int] = Query(None, ge=1, le=1000, description="Maximum number of symptom records to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    order: str = Query("asc", pattern="^(asc|desc)$", description="Sort order: 'asc' (oldest first) or 'desc' (newest first)"),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Retrieve symptom entries for an authorized patient.
    Requires explicit patient_id query parameter to enforce tenant isolation (BOLA defense).
    """
    if patient_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit patient_id query parameter is required to prevent cross-tenant data enumeration."
        )

    verify_patient_access(patient_id, current_user)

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
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create and record a new symptom entry.
    Verifies that caller is authorized to append health entries for symptom_in.patient_id.
    """
    verify_patient_access(symptom_in.patient_id, current_user)
    symptom = SymptomService.create_symptom(db, symptom_in)
    return SymptomCreateResponse(
        success=True,
        message="Symptom recorded successfully",
        data=SymptomResponse.model_validate(symptom)
    )


@router.delete("/{symptom_id}", status_code=status.HTTP_200_OK)
def delete_symptom(
    symptom_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Permanently delete a symptom entry and cascade-delete associated medications.
    Enforces authorization to ensure caller can manage this patient's data.
    """
    symptom = SymptomService.get_symptom_by_id(db, symptom_id)
    if not symptom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Symptom with id '{symptom_id}' not found."
        )
    verify_patient_access(symptom.patient_id, current_user)
    SymptomService.delete_symptom(db, symptom_id)
    return {
        "success": True,
        "message": "Symptom deleted successfully",
        "id": str(symptom_id)
    }


@router.post("/{symptom_id}/updates", response_model=SymptomUpdateCreateResponse, status_code=status.HTTP_201_CREATED)
def add_symptom_update(
    symptom_id: uuid.UUID,
    update_in: SymptomUpdateCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Record a health progression update (e.g. improving, worsening, resolved) for a specific symptom episode.
    """
    symptom = SymptomService.get_symptom_by_id(db, symptom_id)
    if not symptom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Symptom with id '{symptom_id}' not found."
        )
    verify_patient_access(symptom.patient_id, current_user)
    update = SymptomService.add_symptom_update(db, symptom_id, update_in)
    return SymptomUpdateCreateResponse(
        success=True,
        message="Health update recorded successfully",
        data=SymptomUpdateResponse.model_validate(update)
    )


@router.get("/{symptom_id}/updates", response_model=List[SymptomUpdateResponse])
def get_symptom_updates(
    symptom_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Retrieve all chronological health progression updates for a specific symptom episode.
    """
    symptom = SymptomService.get_symptom_by_id(db, symptom_id)
    if not symptom:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Symptom with id '{symptom_id}' not found."
        )
    verify_patient_access(symptom.patient_id, current_user)
    return SymptomService.get_symptom_updates(db, symptom_id)


@router.get("/trends", response_model=PatientAnalyticsResponse)
def get_symptoms_trends(
    patient_id: Optional[uuid.UUID] = Query(None, description="Patient ID to analyze trends for"),
    days: int = Query(default=30, ge=1, le=365, description="Number of days to analyze"),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Calculate symptom trend data under symptoms endpoint (?patient_id=...)."""
    target_id = patient_id or current_user.patient_id or uuid.UUID(settings.DEFAULT_PATIENT_ID)
    verify_patient_access(target_id, current_user)
    return get_analytics_by_query(patient_id=target_id, days=days, current_user=current_user, db=db)
