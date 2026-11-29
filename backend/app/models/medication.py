import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    String,
    DateTime,
    ForeignKey,
    Uuid,
    Index
)
from sqlalchemy.orm import relationship
from app.database import Base


class Medication(Base):
    __tablename__ = "medications"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symptom_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("symptoms.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    name = Column(String(255), nullable=False)
    dosage = Column(String(100), nullable=True)
    frequency = Column(String(100), nullable=True)
    duration = Column(String(100), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc)
    )

    symptom = relationship("Symptom", back_populates="medications")

    __table_args__ = (
        Index("idx_medications_symptom_id", "symptom_id"),
    )

    def __repr__(self):
        return f"<Medication(id='{self.id}', symptom_id='{self.symptom_id}', name='{self.name}', dosage='{self.dosage}')>"
