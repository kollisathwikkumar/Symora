import uuid
import hmac
import hashlib
import secrets
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Uuid, CheckConstraint
from sqlalchemy.orm import relationship
from app.database import Base
from app.config import settings


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc)
    )
    access_key_hash = Column(String(128), nullable=True, index=True)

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

    @staticmethod
    def generate_access_key() -> str:
        """Generate high-entropy patient access key credential."""
        return f"sym_pk_{secrets.token_urlsafe(32)}"

    @staticmethod
    def hash_access_key(raw_key: str) -> str:
        """Compute salted HMAC-SHA256 hash of patient access key."""
        secret = getattr(settings, "JWT_SECRET", "symora-secret").encode("utf-8")
        return hmac.new(secret, raw_key.strip().encode("utf-8"), hashlib.sha256).hexdigest()

    def verify_access_key(self, raw_key: str) -> bool:
        """Constant-time verification of patient access key."""
        if not self.access_key_hash or not raw_key:
            return False
        return hmac.compare_digest(self.access_key_hash, self.hash_access_key(raw_key))

    def __repr__(self):
        return f"<Patient(id='{self.id}', name='{self.name}')>"
