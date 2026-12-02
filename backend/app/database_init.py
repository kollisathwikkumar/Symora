import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.config import settings
from app.database import engine, Base, SessionLocal
from app.models.patient import Patient
from app.models.symptom import Symptom
from app.models.medication import Medication
from app.models.symptom_update import SymptomUpdate


def init_db():
    """Create all tables in the database."""
    Base.metadata.create_all(bind=engine)


DEV_DEFAULT_PATIENT_KEY = "sym_pk_dev_default_patient_key_2026"


def init_default_data(db: Session):
    """Ensure default patient exists if not existing, with hashed access key."""
    default_patient_id = uuid.UUID(settings.DEFAULT_PATIENT_ID)
    patient = db.query(Patient).filter(Patient.id == default_patient_id).first()
    default_key_hash = Patient.hash_access_key(DEV_DEFAULT_PATIENT_KEY)

    if not patient:
        patient = Patient(
            id=default_patient_id,
            name=settings.DEFAULT_PATIENT_NAME,
            created_at=datetime.now(timezone.utc),
            access_key_hash=default_key_hash
        )
        db.add(patient)
        db.commit()
        db.refresh(patient)
    elif not patient.access_key_hash:
        patient.access_key_hash = default_key_hash
        db.commit()
        db.refresh(patient)

    # Ensure all registered patients have a cryptographically random access_key_hash populated
    unhashed_patients = db.query(Patient).filter(Patient.access_key_hash.is_(None)).all()
    for p in unhashed_patients:
        p.access_key_hash = Patient.hash_access_key(Patient.generate_access_key())
    if unhashed_patients:
        db.commit()

    # If symptoms exist and have no medications, seed realistic demo medications
    existing_symptoms = db.query(Symptom).filter(Symptom.patient_id == default_patient_id).all()
    if not existing_symptoms:
        from datetime import timedelta
        base_now = datetime.now(timezone.utc)
        demo_data = [
            ("Persistent throbbing headache in left temple with photophobia", 7, 18, [("Sumatriptan", "50 mg", "Single dose at onset", "1 day")]),
            ("Mild dull ache across forehead after prolonged screen time", 3, 14, [("Paracetamol", "500 mg", "As needed", "2 days")]),
            ("Sharp lower back stiffness upon waking up and walking", 6, 9, [("Ibuprofen", "400 mg", "Twice daily with meals", "3 days")]),
            ("Dry cough and mild scratchy throat discomfort", 4, 4, [("Dextromethorphan", "10 ml", "Every 6 to 8 hours", "4 days")]),
            ("Sudden episodic migraine with dizziness and nausea", 8, 1, [("Sumatriptan", "100 mg", "Single dose", "1 day"), ("Ondansetron", "4 mg", "As needed for nausea", "2 days")]),
        ]
        for desc, sev, days_ago, meds in demo_data:
            s_ts = base_now - timedelta(days=days_ago)
            s = Symptom(
                id=uuid.uuid4(),
                patient_id=default_patient_id,
                symptom_description=desc,
                severity=sev,
                timestamp=s_ts,
                created_at=s_ts,
            )
            for m_name, m_dosage, m_freq, m_dur in meds:
                m = Medication(
                    id=uuid.uuid4(),
                    symptom_id=s.id,
                    name=m_name,
                    dosage=m_dosage,
                    frequency=m_freq,
                    duration=m_dur,
                    created_at=s_ts,
                )
                s.medications.append(m)
            db.add(s)
        db.commit()
    else:
        med_count = db.query(Medication).count()
        if med_count == 0:
            demo_meds = [
                ("Ibuprofen", "400 mg", "Twice daily with meals", "3 days"),
                ("Paracetamol", "500 mg", "Every 6 hours as needed", "5 days"),
                ("Sumatriptan", "50 mg", "Single dose at migraine onset", "1 day"),
            ]
            for idx, s in enumerate(existing_symptoms[:3]):
                name, dosage, freq, dur = demo_meds[idx % len(demo_meds)]
                med = Medication(
                    id=uuid.uuid4(),
                    symptom_id=s.id,
                    name=name,
                    dosage=dosage,
                    frequency=freq,
                    duration=dur,
                    created_at=s.created_at,
                )
                db.add(med)
            db.commit()

        # Seed sample progress updates if none exist
        update_count = db.query(SymptomUpdate).count()
        if update_count == 0 and existing_symptoms:
            from datetime import timedelta
            # Add an improving update to the latest symptom
            latest = existing_symptoms[-1]
            upd1 = SymptomUpdate(
                id=uuid.uuid4(),
                symptom_id=latest.id,
                health_state="improving",
                severity=max(1, latest.severity - 3),
                notes="Took Sumatriptan and rested in a dark room. Throbbing sensation significantly subsided.",
                medication_name="Sumatriptan",
                medication_dosage="50 mg",
                timestamp=latest.timestamp + timedelta(hours=3),
                created_at=latest.timestamp + timedelta(hours=3),
            )
            db.add(upd1)
            db.commit()


if __name__ == "__main__":
    init_db()
    with SessionLocal() as session:
        init_default_data(session)
    print("Database initialized successfully.")

