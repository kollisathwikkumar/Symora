import uuid
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.patient import Patient


class PatientRepository:
    @staticmethod
    def get_by_id(db: Session, patient_id: uuid.UUID) -> Optional[Patient]:
        if isinstance(patient_id, str):
            try:
                patient_id = uuid.UUID(patient_id)
            except ValueError:
                return None
        return db.query(Patient).filter(Patient.id == patient_id).first()

    @staticmethod
    def get_all(db: Session) -> List[Patient]:
        return db.query(Patient).order_by(Patient.name.asc()).all()

    @staticmethod
    def create(db: Session, patient: Patient) -> Patient:
        try:
            db.add(patient)
            db.commit()
            db.refresh(patient)
            return patient
        except Exception:
            db.rollback()
            raise
