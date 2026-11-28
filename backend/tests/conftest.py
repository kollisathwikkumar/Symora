import os
import uuid
import pytest
from datetime import datetime, timezone
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models.patient import Patient
from app.auth import get_current_user, AuthenticatedUser

# In-memory SQLite database for isolated test execution
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    """Ensure each test runs with a clean rate limiter state."""
    from app.rate_limiter import limiter
    with limiter._lock:
        limiter._requests.clear()
    yield
    with limiter._lock:
        limiter._requests.clear()


@pytest.fixture(scope="function")
def db_session():
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(scope="function")
def client(db_session, test_patient):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    def override_get_current_user():
        return AuthenticatedUser(
            user_id=test_patient.id,
            role="clinician",
            patient_id=test_patient.id,
            email="clinician@symora.health"
        )

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def unauthed_client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    # Ensure real authentication dependency runs
    app.dependency_overrides.pop(get_current_user, None)
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def test_patient(db_session):
    patient_id = uuid.uuid4()
    patient = Patient(
        id=patient_id,
        name="Test Patient",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(patient)
    db_session.commit()
    db_session.refresh(patient)
    return patient


@pytest.fixture(scope="function")
def second_patient(db_session):
    patient_id = uuid.uuid4()
    patient = Patient(
        id=patient_id,
        name="Second Patient",
        created_at=datetime.now(timezone.utc)
    )
    db_session.add(patient)
    db_session.commit()
    db_session.refresh(patient)
    return patient
