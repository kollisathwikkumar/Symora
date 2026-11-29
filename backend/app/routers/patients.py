import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth import get_current_user, verify_patient_access, AuthenticatedUser
from app.schemas.patient import PatientCreate, PatientResponse, PatientCreateResponse
from app.schemas.symptom import SymptomResponse
from app.models.patient import Patient
from app.repositories.patient_repository import PatientRepository
from app.services.symptom_service import SymptomService

router = APIRouter(prefix="/patients", tags=["Patients"])


@router.post("", response_model=PatientCreateResponse, status_code=status.HTTP_201_CREATED)
def create_patient(
    patient_in: PatientCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new patient record.
    Restricted to clinicians and administrators to prevent unauthorized profile injection (SYM-VULN-09).
    Generates a high-entropy patient access key for cryptographic authentication.
    """
    if current_user.role not in ("clinician", "admin", "service_role"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Only clinicians and administrators may register new patient profiles."
        )

    from datetime import datetime, timezone
    raw_key = Patient.generate_access_key()
    key_hash = Patient.hash_access_key(raw_key)

    new_patient = Patient(
        id=patient_in.id or uuid.uuid4(),
        name=patient_in.name.strip(),
        created_at=datetime.now(timezone.utc),
        access_key_hash=key_hash
    )
    created = PatientRepository.create(db, new_patient)
    return PatientCreateResponse(
        id=created.id,
        name=created.name,
        created_at=created.created_at,
        access_key=raw_key
    )


@router.get("", response_model=List[PatientResponse])
def get_patients(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List patients.
    Tenant isolation: Patient users can only see their own profile.
    Clinicians and administrators can view all registered patients.
    """
    if current_user.role == "patient":
        if current_user.patient_id:
            p = PatientRepository.get_by_id(db, current_user.patient_id)
            return [p] if p else []
        return []
    return PatientRepository.get_all(db)


@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get single patient by ID with tenant access check."""
    verify_patient_access(patient_id, current_user)
    patient = PatientRepository.get_by_id(db, patient_id)
    if not patient:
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
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Retrieve symptom entries for a specific patient with tenant access validation.
    Sorted in ascending chronological order (oldest first, latest last).
    """
    verify_patient_access(patient_id, current_user)
    return SymptomService.get_patient_symptoms(db, patient_id, limit=limit, offset=offset)


@router.get("/{patient_id}/recent", response_model=List[SymptomResponse])
def get_patient_recent_symptoms(
    patient_id: uuid.UUID,
    limit: int = Query(default=5, ge=1, le=100, description="Maximum number of recent symptom entries (1-100)"),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve the latest recent symptom entries for a patient with tenant access validation."""
    verify_patient_access(patient_id, current_user)
    return SymptomService.get_recent_patient_symptoms(db, patient_id, limit=limit)
