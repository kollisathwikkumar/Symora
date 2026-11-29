import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Text,
    String,
    Integer,
    DateTime,
    ForeignKey,
    Index,
    UniqueConstraint,
    CheckConstraint,
    Uuid
)
from sqlalchemy.orm import relationship
from app.database import Base


class Symptom(Base):
    __tablename__ = "symptoms"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("patients.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    symptom_description = Column(Text, nullable=False)
    severity = Column(Integer, nullable=False)
    original_transcript = Column(Text, nullable=True)
    detected_language = Column(String(32), nullable=True, default="en")
    timestamp = Column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
        default=lambda: datetime.now(timezone.utc)
    )
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc)
    )

    patient = relationship("Patient", back_populates="symptoms")
    medications = relationship("Medication", back_populates="symptom", cascade="all, delete-orphan", lazy="joined")
    updates = relationship(
        "SymptomUpdate",
        back_populates="symptom",
        cascade="all, delete-orphan",
        lazy="joined",
        order_by="SymptomUpdate.timestamp.asc()"
    )

    __table_args__ = (
        CheckConstraint("severity >= 1 AND severity <= 10", name="check_severity_range"),
        CheckConstraint("length(trim(symptom_description)) > 0", name="check_description_non_empty"),
        UniqueConstraint("patient_id", "timestamp", name="uq_patient_timestamp"),
    )

    def __repr__(self):
        return f"<Symptom(id='{self.id}', patient_id='{self.patient_id}', severity={self.severity}, timestamp='{self.timestamp}')>"
