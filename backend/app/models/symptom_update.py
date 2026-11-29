import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    String,
    Integer,
    Text,
    DateTime,
    ForeignKey,
    Uuid,
    Index,
    CheckConstraint
)
from sqlalchemy.orm import relationship
from app.database import Base


class SymptomUpdate(Base):
    __tablename__ = "symptom_updates"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    symptom_id = Column(
        Uuid(as_uuid=True),
        ForeignKey("symptoms.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    health_state = Column(String(50), nullable=False, default="stable")
    severity = Column(Integer, nullable=False)
    notes = Column(Text, nullable=True)
    medication_name = Column(String(255), nullable=True)
    medication_dosage = Column(String(100), nullable=True)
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

    symptom = relationship("Symptom", back_populates="updates")

    __table_args__ = (
        CheckConstraint("severity >= 1 AND severity <= 10", name="check_update_severity_range"),
        Index("idx_symptom_updates_symptom_id", "symptom_id"),
        Index("idx_symptom_updates_timestamp", "timestamp"),
    )

    def __repr__(self):
        return f"<SymptomUpdate(id='{self.id}', symptom_id='{self.symptom_id}', health_state='{self.health_state}', severity={self.severity})>"
