import uuid
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.reminder import Reminder


class ReminderRepository:
    @staticmethod
    def create(db: Session, reminder: Reminder) -> Reminder:
        db.add(reminder)
        db.commit()
        db.refresh(reminder)
        return reminder

    @staticmethod
    def get_by_id(db: Session, reminder_id: uuid.UUID) -> Optional[Reminder]:
        return db.query(Reminder).filter(Reminder.id == reminder_id).first()

    @staticmethod
    def get_by_patient(
        db: Session,
        patient_id: uuid.UUID,
        only_active: bool = False
    ) -> List[Reminder]:
        q = db.query(Reminder).filter(Reminder.patient_id == patient_id)
        if only_active:
            q = q.filter(Reminder.is_active.is_(True))
        return q.order_by(Reminder.reminder_time.asc()).all()

    @staticmethod
    def update(db: Session, reminder: Reminder) -> Reminder:
        db.commit()
        db.refresh(reminder)
        return reminder

    @staticmethod
    def delete(db: Session, reminder: Reminder) -> None:
        db.delete(reminder)
        db.commit()
