import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Boolean, DateTime, Uuid, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("patients.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    medicine_name = Column(String(255), nullable=False)
    dosage = Column(String(100), nullable=True)
    reminder_time = Column(DateTime(timezone=True), nullable=False, index=True)
    frequency = Column(String(50), nullable=False, default="once")
    instructions = Column(Text, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True, index=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc)
    )

    patient = relationship("Patient", back_populates="reminders")

    def __repr__(self):
        return f"<Reminder(id='{self.id}', medicine='{self.medicine_name}', time='{self.reminder_time}')>"
