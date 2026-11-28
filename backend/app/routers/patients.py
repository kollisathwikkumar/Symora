import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from app.dependencies.database import get_db
from app.schemas.patient import PatientCreate, PatientResponse
from app.schemas.symptom import SymptomResponse
from app.models.patient import Patient
from app.repositories.patient_repository import PatientRepository
from app.services.symptom_service import SymptomService

router = APIRouter(prefix="/patients", tags=["Patients"])


@router.post("", response_model=PatientResponse, status_code=status.HTTP_201_CREATED)
def create_patient(patient_in: PatientCreate, db: Session = Depends(get_db)):
    """Create a new patient record."""
    from datetime import datetime, timezone
    new_patient = Patient(
        id=patient_in.id or uuid.uuid4(),
        name=patient_in.name.strip(),
        created_at=datetime.now(timezone.utc)
    )
    return PatientRepository.create(db, new_patient)


@router.get("", response_model=List[PatientResponse])
def get_patients(db: Session = Depends(get_db)):
    """List all patients."""
    return PatientRepository.get_all(db)


@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: uuid.UUID, db: Session = Depends(get_db)):
    """Get single patient by ID."""
    patient = PatientRepository.get_by_id(db, patient_id)
    if not patient:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Patient with id '{patient_id}' not found."
        )
    return patient


@router.get("/{patient_id}/symptoms", response_model=List[SymptomResponse])
def get_patient_symptoms(
    patient_id: uuid.UUID,
    limit: Optional[int] = Query(None, ge=1, le=1000, description="Maximum number of symptom records to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    db: Session = Depends(get_db)
):
    """
    Retrieve symptom entries for a specific patient.
    Sorted in ascending chronological order (oldest first, latest last).
    Supports optional limit and offset pagination.
    """
    return SymptomService.get_patient_symptoms(db, patient_id, limit=limit, offset=offset)


@router.get("/{patient_id}/recent", response_model=List[SymptomResponse])
def get_patient_recent_symptoms(
    patient_id: uuid.UUID, limit: int = 5, db: Session = Depends(get_db)
):
    """Retrieve the latest recent symptom entries for a patient."""
    return SymptomService.get_recent_patient_symptoms(db, patient_id, limit=limit)
