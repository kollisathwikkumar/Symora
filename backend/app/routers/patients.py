import uuid
from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.dependencies.database import get_db
from app.schemas.patient import PatientResponse
from app.schemas.symptom import SymptomResponse
from app.repositories.patient_repository import PatientRepository
from app.services.symptom_service import SymptomService

router = APIRouter(prefix="/patients", tags=["Patients"])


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
def get_patient_symptoms(patient_id: uuid.UUID, db: Session = Depends(get_db)):
    """
    Retrieve all symptom entries for a specific patient.
    Sorted in ascending chronological order (oldest first, latest last).
    """
    return SymptomService.get_patient_symptoms(db, patient_id)


@router.get("/{patient_id}/recent", response_model=List[SymptomResponse])
def get_patient_recent_symptoms(
    patient_id: uuid.UUID, limit: int = 5, db: Session = Depends(get_db)
):
    """Retrieve the latest recent symptom entries for a patient."""
    return SymptomService.get_recent_patient_symptoms(db, patient_id, limit=limit)
