import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Uuid, CheckConstraint
from sqlalchemy.orm import relationship
from app.database import Base


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc)
    )

    symptoms = relationship(
        "Symptom",
        back_populates="patient",
        cascade="all, delete-orphan",
        order_by="Symptom.timestamp.asc()"
    )

    reminders = relationship(
        "Reminder",
        back_populates="patient",
        cascade="all, delete-orphan",
        order_by="Reminder.reminder_time.asc()"
    )

    __table_args__ = (
        CheckConstraint("length(trim(name)) > 0", name="check_patient_name_non_empty"),
    )

    def __repr__(self):
        return f"<Patient(id='{self.id}', name='{self.name}')>"
