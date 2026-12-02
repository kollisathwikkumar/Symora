import io
import uuid
import wave
from datetime import datetime, timezone, timedelta
import pytest
from fastapi import status
from fastapi.testclient import TestClient

from app.main import app
from app.config import settings
from app.auth import create_access_token, AuthenticatedUser
from app.models.patient import Patient


def create_test_wav_bytes(duration_sec: float = 0.5, sample_rate: int = 16000) -> bytes:
    """Generate a valid silent 16kHz mono WAV file in bytes."""
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        num_frames = int(duration_sec * sample_rate)
        w.writeframes(b"\x00\x00" * num_frames)
    buf.seek(0)
    return buf.read()


class TestSecurityAuthAndTenantIsolation:
    """SYM-SEC-01: Authentication & BOLA/IDOR Tenant Isolation Tests."""

    def test_unauthenticated_patients_list_rejected(self, unauthed_client):
        res = unauthed_client.get("/api/patients")
        assert res.status_code == status.HTTP_401_UNAUTHORIZED
        assert "Authentication required" in res.json()["detail"]

    def test_unauthenticated_patient_symptoms_rejected(self, unauthed_client, test_patient):
        res = unauthed_client.get(f"/api/patients/{test_patient.id}/symptoms")
        assert res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_invalid_bearer_token_rejected(self, unauthed_client):
        res = unauthed_client.get("/api/patients", headers={"Authorization": "Bearer invalid-tampered-token"})
        assert res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_symptoms_without_patient_id_rejected(self, client):
        """Disallow unconstrained bulk dumping of symptoms across all patients."""
        res = client.get("/api/symptoms")
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        assert "Explicit patient_id query parameter is required" in res.json()["detail"]

    def test_bola_idor_patient_cannot_read_another_patient_symptoms(self, unauthed_client, test_patient, second_patient):
        """Patient 1 must receive 403 Forbidden when requesting Patient 2's symptoms."""
        patient_token = create_access_token(
            user_id=test_patient.id,
            role="patient",
            patient_id=test_patient.id
        )

        res = unauthed_client.get(
            f"/api/patients/{second_patient.id}/symptoms",
            headers={"Authorization": f"Bearer {patient_token}"}
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
        assert "Access forbidden" in res.json()["detail"]

    def test_bola_idor_patient_cannot_post_symptom_to_another_patient(self, unauthed_client, test_patient, second_patient):
        """Patient 1 cannot inject symptoms into Patient 2's health record."""
        patient_token = create_access_token(
            user_id=test_patient.id,
            role="patient",
            patient_id=test_patient.id
        )

        res = unauthed_client.post(
            "/api/symptoms",
            headers={"Authorization": f"Bearer {patient_token}"},
            json={
                "patient_id": str(second_patient.id),
                "symptom_description": "Tampered symptom entry",
                "severity": 9
            }
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN

    def test_patient_can_access_own_records(self, unauthed_client, test_patient):
        """Patient 1 can access their own health records."""
        patient_token = create_access_token(
            user_id=test_patient.id,
            role="patient",
            patient_id=test_patient.id
        )

        res = unauthed_client.get(
            f"/api/patients/{test_patient.id}/symptoms",
            headers={"Authorization": f"Bearer {patient_token}"}
        )
        assert res.status_code == status.HTTP_200_OK

    def test_patient_enumeration_prevention(self, unauthed_client, test_patient, second_patient):
        """When a patient lists /patients, only their own patient record is returned."""
        patient_token = create_access_token(
            user_id=test_patient.id,
            role="patient",
            patient_id=test_patient.id
        )

        res = unauthed_client.get(
            "/api/patients",
            headers={"Authorization": f"Bearer {patient_token}"}
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert len(data) == 1
        assert data[0]["id"] == str(test_patient.id)


class TestSecurityAudioValidation:
    """SYM-SEC-04: Audio Magic Byte & Maximum Duration Validation Tests."""

    def test_fake_audio_magic_byte_rejected(self, client):
        """Arbitrary text uploaded with audio MIME type must be rejected by container inspection."""
        fake_payload = b"NOT_A_REAL_WAV_FILE_HEADER_DATA"
        res = client.post(
            "/api/voice/transcribe",
            files={"file": ("malicious.wav", fake_payload, "audio/wav")}
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        assert "unrecognized audio container signature" in res.json()["detail"].lower()

    def test_excessive_audio_duration_rejected(self, client):
        """Audio exceeding 90 seconds must be rejected to prevent OOM/CPU bombs."""
        long_wav_bytes = create_test_wav_bytes(duration_sec=92.0)
        res = client.post(
            "/api/voice/transcribe",
            files={"file": ("long_audio.wav", long_wav_bytes, "audio/wav")}
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        assert "exceeds maximum allowed threshold of 90 seconds" in res.json()["detail"]


class TestSecurityHttpHeadersAndCors:
    """SYM-SEC-05 & SYM-SEC-08, SYM-VULN-13: Security Headers and CORS Hygiene Tests."""

    def test_security_headers_present_on_response(self, client):
        res = client.get("/health")
        assert res.status_code == 200
        headers = res.headers
        assert headers.get("X-Content-Type-Options") == "nosniff"
        assert headers.get("X-Frame-Options") == "DENY"
        assert headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
        assert "microphone=(self)" in headers.get("Permissions-Policy", "")
        assert "max-age=31536000" in headers.get("Strict-Transport-Security", "")
        assert "default-src 'self'" in headers.get("Content-Security-Policy", "")


class TestSecurityInputValidation:
    """SYM-SEC-06: Pydantic Max Length Validation."""

    def test_symptom_description_exceeding_2000_chars_rejected(self, client, test_patient):
        huge_desc = "Pain " * 501  # > 2500 chars
        res = client.post(
            "/api/symptoms",
            json={
                "patient_id": str(test_patient.id),
                "symptom_description": huge_desc,
                "severity": 5
            }
        )
        assert res.status_code in (422, status.HTTP_422_UNPROCESSABLE_ENTITY)
        assert res.json()["success"] is False


class TestDeepSecurityRemediations:
    """Targeted regression tests for SYM-VULN-01 through SYM-VULN-13."""

    def test_unauthenticated_clinician_token_minting_forbidden(self, unauthed_client):
        """SYM-VULN-01: Anonymous users cannot mint clinician tokens without valid admin key."""
        res = unauthed_client.post(
            "/api/auth/token",
            json={"role": "clinician"}
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
        assert "Unauthorized privilege escalation" in res.json()["detail"]

    def test_authorized_clinician_token_minting(self, unauthed_client):
        """SYM-VULN-01: Callers providing valid admin_key (DEV_AUTH_TOKEN in dev, or JWT_SECRET) can mint clinician token."""
        res = unauthed_client.post(
            "/api/auth/token",
            json={"role": "clinician", "admin_key": settings.DEV_AUTH_TOKEN}
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["role"] == "clinician"
        assert "access_token" in data

    def test_authorized_clinician_token_minting_with_jwt_secret(self, unauthed_client):
        """SYM-VULN-01: Callers providing settings.JWT_SECRET as admin_key can mint clinician token."""
        res = unauthed_client.post(
            "/api/auth/token",
            json={"role": "clinician", "admin_key": settings.JWT_SECRET}
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["role"] == "clinician"
        assert "access_token" in data

    def test_dev_auth_token_rejected_for_minting_in_production(self, unauthed_client, monkeypatch):
        """SYM-VULN-01 & SYM-VULN-02: DEV_AUTH_TOKEN cannot be used to mint clinician token in production."""
        monkeypatch.setattr(settings, "ENVIRONMENT", "production")
        res = unauthed_client.post(
            "/api/auth/token",
            json={"role": "clinician", "admin_key": "symora-dev-clinician-secret-token-2026"}
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN

    def test_unauthenticated_arbitrary_patient_token_minting_rejected(self, unauthed_client, test_patient):
        """Tenant Isolation: Anonymous callers cannot mint tokens for arbitrary patient IDs without verification."""
        res = unauthed_client.post(
            "/api/auth/token",
            json={"role": "patient", "patient_id": str(test_patient.id)}
        )
        assert res.status_code == status.HTTP_401_UNAUTHORIZED
        assert "Patient identity verification required" in res.json()["detail"]

    def test_authenticated_patient_token_minting_with_valid_key(self, unauthed_client, db_session):
        """Verified Patient Identity: Patient providing valid patient_key receives bound JWT."""
        raw_key = Patient.generate_access_key()
        patient = Patient(
            id=uuid.uuid4(),
            name="Alice Verified",
            access_key_hash=Patient.hash_access_key(raw_key)
        )
        db_session.add(patient)
        db_session.commit()

        res = unauthed_client.post(
            "/api/auth/token",
            json={
                "role": "patient",
                "patient_id": str(patient.id),
                "patient_key": raw_key
            }
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["role"] == "patient"
        assert data["patient_id"] == str(patient.id)
        assert "access_token" in data

    def test_patient_token_minting_with_invalid_key_rejected(self, unauthed_client, db_session):
        """Tenant Isolation: Patient providing invalid patient_key is rejected."""
        raw_key = Patient.generate_access_key()
        patient = Patient(
            id=uuid.uuid4(),
            name="Bob Target",
            access_key_hash=Patient.hash_access_key(raw_key)
        )
        db_session.add(patient)
        db_session.commit()

        res = unauthed_client.post(
            "/api/auth/token",
            json={
                "role": "patient",
                "patient_id": str(patient.id),
                "patient_key": "sym_pk_invalid_attacker_key"
            }
        )
        assert res.status_code == status.HTTP_401_UNAUTHORIZED
        assert "Patient authentication failed" in res.json()["detail"]

    def test_predictable_uuid_patient_key_rejected(self, unauthed_client, db_session):
        """Tenant Isolation: Predictable sym_pk_<uuid> key must NOT bypass access_key verification even in dev."""
        raw_key = Patient.generate_access_key()
        patient = Patient(
            id=uuid.uuid4(),
            name="Carol Isolated",
            access_key_hash=Patient.hash_access_key(raw_key)
        )
        db_session.add(patient)
        db_session.commit()

        res = unauthed_client.post(
            "/api/auth/token",
            json={
                "role": "patient",
                "patient_id": str(patient.id),
                "patient_key": f"sym_pk_{patient.id}"
            }
        )
        assert res.status_code == status.HTTP_401_UNAUTHORIZED
        assert "Patient authentication failed" in res.json()["detail"]

    def test_clinician_delegated_patient_token_minting(self, unauthed_client, test_patient):
        """Clinician Delegation: Clinicians with admin_key can mint tokens for any patient."""
        res = unauthed_client.post(
            "/api/auth/token",
            json={
                "role": "patient",
                "patient_id": str(test_patient.id),
                "admin_key": settings.DEV_AUTH_TOKEN
            }
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["role"] == "patient"
        assert data["patient_id"] == str(test_patient.id)

    def test_dev_sandbox_default_patient_token_minting(self, unauthed_client):
        """Dev Sandbox: Default patient (Alex Johnson) is permitted for zero-config local testing in dev/test."""
        res = unauthed_client.post(
            "/api/auth/token",
            json={"role": "patient", "patient_id": settings.DEFAULT_PATIENT_ID}
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["role"] == "patient"
        assert data["patient_id"] == settings.DEFAULT_PATIENT_ID

    def test_dev_tokens_rejected_in_production(self, unauthed_client, monkeypatch):
        """SYM-VULN-02: Hardcoded dev tokens are rejected when ENVIRONMENT != development."""
        monkeypatch.setattr(settings, "ENVIRONMENT", "production")
        res = unauthed_client.get(
            "/api/patients",
            headers={"Authorization": "Bearer dev-clinician-token"}
        )
        assert res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_patient_user_cannot_create_patient_profile(self, unauthed_client, test_patient):
        """SYM-VULN-09: Patient users are forbidden from registering patient profiles."""
        patient_token = create_access_token(
            user_id=test_patient.id,
            role="patient",
            patient_id=test_patient.id
        )
        res = unauthed_client.post(
            "/api/patients",
            headers={"Authorization": f"Bearer {patient_token}"},
            json={"name": "Attacker Injected Patient"}
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
        assert "Only clinicians and administrators may register new patient profiles" in res.json()["detail"]

    def test_invalid_src_lang_rejected_on_translate(self, client):
        """SYM-VULN-12: Unvalidated language code format is rejected with HTTP 422."""
        res = client.post(
            "/api/voice/translate",
            json={"text": "Hello world", "src_lang": "invalid_malformed_lang_code_123"}
        )
        assert res.status_code in (422, status.HTTP_422_UNPROCESSABLE_ENTITY)

    def test_rate_limiter_throttles_excessive_transcribe_requests(self, client):
        """SYM-VULN-06: Rapid transcribe calls trigger HTTP 429 Too Many Requests."""
        wav_bytes = create_test_wav_bytes(duration_sec=0.2)
        # Threshold for transcribe is 10 requests per minute
        hit_429 = False
        for _ in range(15):
            res = client.post(
                "/api/voice/transcribe",
                files={"file": ("sample.wav", wav_bytes, "audio/wav")}
            )
            if res.status_code == status.HTTP_429_TOO_MANY_REQUESTS:
                hit_429 = True
                assert "Too many requests" in res.json()["message"]
                assert "Retry-After" in res.headers
                break
        assert hit_429 is True

    def test_user_metadata_privilege_escalation_blocked(self, unauthed_client, test_patient):
        """SYM-SEC-101: Tokens with user_metadata specifying role=clinician are NOT elevated."""
        import jwt
        token = jwt.encode(
            {
                "sub": str(test_patient.id),
                "role": "patient",
                "user_metadata": {"role": "clinician"},  # User-controlled metadata
                "iss": "symora-health-auth",
                "aud": "authenticated"
            },
            settings.JWT_SECRET,
            algorithm="HS256"
        )
        res = unauthed_client.post(
            "/api/patients",
            headers={"Authorization": f"Bearer {token}"},
            json={"name": "Attacker Exploiting Metadata"}
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
        assert "Only clinicians and administrators" in res.json()["detail"]

    def test_invalid_issuer_rejected(self, unauthed_client, test_patient):
        """SYM-SEC-103: Tokens from unauthorized issuers are rejected."""
        import jwt
        token = jwt.encode(
            {
                "sub": str(test_patient.id),
                "role": "patient",
                "iss": "rogue-external-auth",
                "aud": "authenticated"
            },
            settings.JWT_SECRET,
            algorithm="HS256"
        )
        res = unauthed_client.get(
            f"/api/patients/{test_patient.id}",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert res.status_code == status.HTTP_401_UNAUTHORIZED
        assert "Invalid token issuer" in res.json()["detail"]

    def test_rate_limit_bypass_header_blocked_in_production(self, client, monkeypatch):
        """SYM-SEC-105: X-Test-Bypass-Rate-Limit header is ineffective in non-test environments."""
        monkeypatch.setattr(settings, "ENVIRONMENT", "production")
        wav_bytes = create_test_wav_bytes(duration_sec=0.2)
        hit_429 = False
        for _ in range(15):
            res = client.post(
                "/api/voice/transcribe",
                files={"file": ("sample.wav", wav_bytes, "audio/wav")},
                headers={"X-Test-Bypass-Rate-Limit": "symora-test-rate-limit-bypass-key"}
            )
            if res.status_code == status.HTTP_429_TOO_MANY_REQUESTS:
                hit_429 = True
                break
        assert hit_429 is True

    def test_future_symptom_timestamp_rejected(self, client, test_patient):
        """SYM-SEC-108: Symptom timestamps far in the future are rejected with 422."""
        from datetime import timedelta
        future_time = datetime.now(timezone.utc) + timedelta(days=365)
        res = client.post(
            "/api/symptoms",
            json={
                "patient_id": str(test_patient.id),
                "symptom_description": "Fever and headache in the future",
                "severity": 6,
                "timestamp": future_time.isoformat()
            }
        )
        assert res.status_code in (422, status.HTTP_422_UNPROCESSABLE_ENTITY)
        assert "future" in res.text.lower()

    def test_temporal_causality_symptom_update_before_onset_rejected(self, client, test_patient):
        """SYM-SEC-109: Health updates dated before initial symptom onset are rejected with 400."""
        from datetime import timedelta
        onset = datetime.now(timezone.utc) - timedelta(hours=2)
        # Create symptom with timestamp = onset
        s_res = client.post(
            "/api/symptoms",
            json={
                "patient_id": str(test_patient.id),
                "symptom_description": "Acute back pain",
                "severity": 7,
                "timestamp": onset.isoformat()
            }
        )
        assert s_res.status_code == status.HTTP_201_CREATED
        s_id = s_res.json()["data"]["id"]

        # Attempt update dated 1 hour BEFORE symptom onset
        earlier_time = onset - timedelta(hours=1)
        up_res = client.post(
            f"/api/symptoms/{s_id}/updates",
            json={
                "health_state": "worsening",
                "severity": 8,
                "timestamp": earlier_time.isoformat()
            }
        )
        assert up_res.status_code == status.HTTP_400_BAD_REQUEST
        assert "precede initial symptom onset" in up_res.json()["detail"]

    def test_reminder_creation_for_nonexistent_patient_rejected(self, client):
        """SYM-SEC-110: Creating a reminder for non-existent patient returns 404."""
        non_existent_id = uuid.uuid4()
        res = client.post(
            "/api/reminders",
            json={
                "patient_id": str(non_existent_id),
                "medicine_name": "Paracetamol 500mg",
                "reminder_time": datetime.now(timezone.utc).isoformat()
            }
        )
        assert res.status_code == status.HTTP_404_NOT_FOUND

    def test_recent_symptoms_invalid_limit_rejected(self, client, test_patient):
        """SYM-SEC-113: Limit must be bounded between 1 and 100."""
        res_neg = client.get(f"/api/patients/{test_patient.id}/recent?limit=0")
        assert res_neg.status_code in (422, status.HTTP_422_UNPROCESSABLE_ENTITY)

        res_over = client.get(f"/api/patients/{test_patient.id}/recent?limit=500")
        assert res_over.status_code in (422, status.HTTP_422_UNPROCESSABLE_ENTITY)

    def test_clinician_minting_token_for_nonexistent_patient_rejected(self, unauthed_client):
        """SYM-SEC-114: Clinicians cannot mint tokens bound to non-existent patients."""
        fake_uuid = uuid.uuid4()
        res = unauthed_client.post(
            "/api/auth/token",
            json={
                "role": "patient",
                "patient_id": str(fake_uuid),
                "admin_key": settings.DEV_AUTH_TOKEN
            }
        )
        assert res.status_code == status.HTTP_404_NOT_FOUND

