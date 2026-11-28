import uuid
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from app.config import settings
from app.database import engine, Base, SessionLocal
from app.models.patient import Patient
from app.models.symptom import Symptom


def init_db():
    """Create all tables in the database."""
    Base.metadata.create_all(bind=engine)


def seed_demo_data(db: Session):
    """Seed demonstration patient and initial records if not existing."""
    demo_patient_id = uuid.UUID(settings.DEMO_PATIENT_ID)
    patient = db.query(Patient).filter(Patient.id == demo_patient_id).first()

    if not patient:
        patient = Patient(
            id=demo_patient_id,
            name=settings.DEMO_PATIENT_NAME,
            created_at=datetime.now(timezone.utc) - timedelta(days=35)
        )
        db.add(patient)
        db.commit()
        db.refresh(patient)

    # Check if patient already has symptoms; if not, seed realistic historical symptoms
    existing_count = db.query(Symptom).filter(Symptom.patient_id == demo_patient_id).count()
    if existing_count == 0:
        base_time = datetime.now(timezone.utc)
        sample_symptoms = [
            ("Mild dull tension headache in the temporal region", 3, base_time - timedelta(days=20, hours=4)),
            ("Persistent throbbing headache after prolonged screen time", 6, base_time - timedelta(days=14, hours=2)),
            ("Fatigue, slight nausea, and light sensitivity", 5, base_time - timedelta(days=9, hours=6)),
            ("Sharp lower back stiffness upon waking up", 7, base_time - timedelta(days=4, hours=1)),
            ("Residual mild ache in neck and upper back", 4, base_time - timedelta(days=1, hours=3)),
            ("Slight dizziness and dry cough in the morning", 3, base_time - timedelta(hours=5)),
        ]

        for desc, sev, ts in sample_symptoms:
            symptom = Symptom(
                id=uuid.uuid4(),
                patient_id=demo_patient_id,
                symptom_description=desc,
                severity=sev,
                timestamp=ts,
                created_at=ts
            )
            db.add(symptom)

        db.commit()


if __name__ == "__main__":
    init_db()
    with SessionLocal() as session:
        seed_demo_data(session)
    print("Database initialized and demo data seeded successfully.")
