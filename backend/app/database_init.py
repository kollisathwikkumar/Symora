import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.config import settings
from app.database import engine, Base, SessionLocal
from app.models.patient import Patient


def init_db():
    """Create all tables in the database."""
    Base.metadata.create_all(bind=engine)


def init_default_data(db: Session):
    """Ensure default patient exists if not existing."""
    default_patient_id = uuid.UUID(settings.DEFAULT_PATIENT_ID)
    patient = db.query(Patient).filter(Patient.id == default_patient_id).first()

    if not patient:
        patient = Patient(
            id=default_patient_id,
            name=settings.DEFAULT_PATIENT_NAME,
            created_at=datetime.now(timezone.utc)
        )
        db.add(patient)
        db.commit()
        db.refresh(patient)


if __name__ == "__main__":
    init_db()
    with SessionLocal() as session:
        init_default_data(session)
    print("Database initialized successfully.")

