import uuid
import time
from datetime import datetime, timezone
from typing import List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.models.symptom import Symptom
from app.schemas.symptom import SymptomCreate
from app.repositories.patient_repository import PatientRepository
from app.repositories.symptom_repository import SymptomRepository


class SymptomService:
    @staticmethod
    def create_symptom(db: Session, symptom_in: SymptomCreate) -> Symptom:
        # Verify that patient exists
        patient = PatientRepository.get_by_id(db, symptom_in.patient_id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with id '{symptom_in.patient_id}' not found."
            )

        # Retry logic for unique timestamp constraint on (patient_id, timestamp)
        max_retries = 3
        for attempt in range(max_retries):
            ts = datetime.now(timezone.utc)
            symptom = Symptom(
                id=uuid.uuid4(),
                patient_id=symptom_in.patient_id,
                symptom_description=symptom_in.symptom_description,
                severity=symptom_in.severity,
                timestamp=ts,
                created_at=ts,
            )
            try:
                created = SymptomRepository.create(db, symptom)
                return created
            except IntegrityError as e:
                db.rollback()
                if "uq_patient_timestamp" in str(e) or "unique constraint" in str(e).lower():
                    # Sleep 5ms and retry with microsecond difference
                    time.sleep(0.005)
                    if attempt == max_retries - 1:
                        raise HTTPException(
                            status_code=status.HTTP_409_CONFLICT,
                            detail="A symptom record with the exact timestamp already exists. Please retry."
                        )
                else:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Failed to record symptom due to database constraint violation."
                    )

    @staticmethod
    def get_patient_symptoms(db: Session, patient_id: uuid.UUID) -> List[Symptom]:
        patient = PatientRepository.get_by_id(db, patient_id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with id '{patient_id}' not found."
            )
        return SymptomRepository.get_by_patient_id(db, patient_id, order_asc=True)

    @staticmethod
    def get_recent_patient_symptoms(db: Session, patient_id: uuid.UUID, limit: int = 5) -> List[Symptom]:
        patient = PatientRepository.get_by_id(db, patient_id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with id '{patient_id}' not found."
            )
        return SymptomRepository.get_recent_by_patient_id(db, patient_id, limit=limit)
