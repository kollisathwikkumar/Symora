import uuid
from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.symptom import Symptom
from app.models.symptom_update import SymptomUpdate


class SymptomRepository:
    @staticmethod
    def get_by_id(db: Session, symptom_id: uuid.UUID) -> Optional[Symptom]:
        return db.query(Symptom).filter(Symptom.id == symptom_id).first()

    @staticmethod
    def delete(db: Session, symptom: Symptom) -> None:
        db.delete(symptom)
        db.commit()

    @staticmethod
    def create(db: Session, symptom: Symptom) -> Symptom:
        db.add(symptom)
        db.commit()
        db.refresh(symptom)
        return symptom

    @staticmethod
    def add_update(db: Session, update: SymptomUpdate) -> SymptomUpdate:
        db.add(update)
        db.commit()
        db.refresh(update)
        return update

    @staticmethod
    def get_updates_by_symptom_id(db: Session, symptom_id: uuid.UUID) -> List[SymptomUpdate]:
        return (
            db.query(SymptomUpdate)
            .filter(SymptomUpdate.symptom_id == symptom_id)
            .order_by(SymptomUpdate.timestamp.asc())
            .all()
        )

    @staticmethod
    def get_symptoms(
        db: Session,
        patient_id: Optional[uuid.UUID] = None,
        order_asc: bool = True,
        limit: Optional[int] = None,
        offset: int = 0
    ) -> List[Symptom]:
        query = db.query(Symptom)
        if patient_id is not None:
            query = query.filter(Symptom.patient_id == patient_id)

        if order_asc:
            query = query.order_by(Symptom.timestamp.asc())
        else:
            query = query.order_by(Symptom.timestamp.desc())

        if offset > 0:
            query = query.offset(offset)
        if limit is not None:
            query = query.limit(limit)

        return query.all()

    @staticmethod
    def get_by_patient_id(
        db: Session,
        patient_id: uuid.UUID,
        order_asc: bool = True,
        limit: Optional[int] = None,
        offset: int = 0
    ) -> List[Symptom]:
        return SymptomRepository.get_symptoms(
            db,
            patient_id=patient_id,
            order_asc=order_asc,
            limit=limit,
            offset=offset
        )

    @staticmethod
    def get_recent_by_patient_id(db: Session, patient_id: uuid.UUID, limit: int = 5) -> List[Symptom]:
        return (
            db.query(Symptom)
            .filter(Symptom.patient_id == patient_id)
            .order_by(Symptom.timestamp.desc())
            .limit(limit)
            .all()
        )

    @staticmethod
    def get_by_patient_id_in_timerange(
        db: Session, patient_id: uuid.UUID, start_time: datetime, end_time: datetime
    ) -> List[Symptom]:
        return (
            db.query(Symptom)
            .filter(
                Symptom.patient_id == patient_id,
                Symptom.timestamp >= start_time,
                Symptom.timestamp <= end_time,
            )
            .order_by(Symptom.timestamp.asc())
            .all()
        )
