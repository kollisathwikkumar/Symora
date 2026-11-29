import uuid
import pytest
from unittest.mock import patch
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

import app.auth as auth_module
from app.auth import create_access_token, get_current_user, AuthenticatedUser


def test_create_access_token_valid():
    """Verify that create_access_token creates a verifiable JWT token."""
    user_id = uuid.uuid4()
    patient_id = uuid.uuid4()
    token = create_access_token(user_id=user_id, role="patient", patient_id=patient_id)
    assert isinstance(token, str)
    assert len(token) > 20

    # Validate that get_current_user decodes it properly
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    user = get_current_user(creds)
    assert user.user_id == user_id
    assert user.role == "patient"
    assert user.patient_id == patient_id


def test_get_current_user_dev_tokens():
    """Verify that development tokens resolve in dev/test mode."""
    creds_clinician = HTTPAuthorizationCredentials(scheme="Bearer", credentials="dev-clinician-token")
    user_clinician = get_current_user(creds_clinician)
    assert user_clinician.role == "clinician"
    assert user_clinician.email == "clinician@symora.health"

    creds_patient = HTTPAuthorizationCredentials(scheme="Bearer", credentials="dev-patient-token")
    user_patient = get_current_user(creds_patient)
    assert user_patient.role == "patient"
    assert user_patient.email == "patient@symora.health"


def test_defensive_jwt_missing_on_create_token():
    """Verify that if jwt is None, create_access_token raises an informative RuntimeError."""
    with patch.object(auth_module, "jwt", None):
        with pytest.raises(RuntimeError) as exc_info:
            create_access_token(user_id=uuid.uuid4())
        assert "PyJWT is required" in str(exc_info.value)


def test_defensive_jwt_missing_on_decode_token():
    """Verify that if jwt is None, attempting to decode an arbitrary token raises 500 with helpful info."""
    with patch.object(auth_module, "jwt", None):
        creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="some-arbitrary-token")
        with pytest.raises(HTTPException) as exc_info:
            get_current_user(creds)
        assert exc_info.value.status_code == 500
        assert "JWT library (PyJWT) is not available" in exc_info.value.detail
