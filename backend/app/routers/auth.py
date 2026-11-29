import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.auth import create_access_token, get_current_user, AuthenticatedUser
from app.config import settings
from app.database import get_db
from app.repositories.patient_repository import PatientRepository

router = APIRouter(prefix="/auth", tags=["Authentication"])


class TokenRequest(BaseModel):
    role: str = Field(default="patient", description="Requested role: 'patient', 'clinician', or 'admin'")
    patient_id: Optional[uuid.UUID] = Field(default=None, description="Optional bound patient UUID")
    patient_key: Optional[str] = Field(default=None, description="Patient access key / secret for identity verification")
    user_id: Optional[uuid.UUID] = Field(default=None, description="Optional user UUID")
    admin_key: Optional[str] = Field(default=None, description="Administrator key required for clinician/admin roles or delegated token minting")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    patient_id: Optional[uuid.UUID]
    user_id: uuid.UUID


@router.post("/token", response_model=TokenResponse)
def get_auth_token(req: TokenRequest, db: Session = Depends(get_db)):
    """
    Issue a signed JWT authentication token with verified identity.
    - Clinician/admin roles require valid administrator credentials (admin_key).
    - Patient tokens require patient identity verification:
        * Path 1: Clinician delegation via valid admin_key.
        * Path 2: Direct patient authentication via patient_key (verified against DB hash).
        * Path 3: Development sandbox exception strictly for DEFAULT_PATIENT_ID in dev/test environments.
    Any unverified claim of another patient's ID is rejected with HTTP 401 Unauthorized,
    preventing identity spoofing and upholding tenant isolation.
    """
    default_patient_uuid = uuid.UUID(settings.DEFAULT_PATIENT_ID)
    role = req.role.lower().strip()
    if role not in ("clinician", "patient", "admin"):
        role = "patient"

    is_dev_env = getattr(settings, "ENVIRONMENT", "development").lower() in ("development", "test", "testing")
    valid_admin_keys = [settings.JWT_SECRET]
    if is_dev_env and getattr(settings, "DEV_AUTH_TOKEN", None):
        valid_admin_keys.append(settings.DEV_AUTH_TOKEN)

    # Prevent unauthenticated privilege escalation (SYM-VULN-01)
    if role in ("clinician", "admin"):
        if not req.admin_key or req.admin_key not in valid_admin_keys:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Unauthorized privilege escalation: minting '{role}' token requires valid administrator credentials."
            )
        patient_id = req.patient_id
        uid = req.user_id or uuid.uuid4()
        token = create_access_token(
            user_id=uid,
            role=role,
            patient_id=patient_id
        )
        return TokenResponse(
            access_token=token,
            token_type="bearer",
            role=role,
            patient_id=patient_id,
            user_id=uid
        )

    # Patient role authentication & identity verification
    target_patient_id = req.patient_id or default_patient_uuid
    uid = req.user_id or target_patient_id
    verified = False
    auth_method = "unverified"

    # Path A: Clinician delegation (clinician possesses valid admin_key)
    if req.admin_key and req.admin_key in valid_admin_keys:
        verified = True
        auth_method = "clinician_delegation"
    # Path B: Direct patient access key verification
    elif req.patient_key:
        patient = PatientRepository.get_by_id(db, target_patient_id)
        if patient and patient.verify_access_key(req.patient_key):
            verified = True
            auth_method = "patient_access_key"
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Patient authentication failed: Invalid patient_key for patient '{target_patient_id}'."
            )
    # Path C: Dev sandbox default patient exception for local testing/dev
    elif is_dev_env and target_patient_id == default_patient_uuid:
        verified = True
        auth_method = "dev_default_sandbox"

    # REJECT UNVERIFIED IDENTITY CLAIMS (Tenant Isolation / IDOR Defense)
    if not verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Patient identity verification required: Issuing a token for patient '{target_patient_id}' requires a valid patient_key or administrator credentials. Caller cannot claim another patient's identity without verification."
        )

    token = create_access_token(
        user_id=uid,
        role="patient",
        patient_id=target_patient_id,
        extra_claims={"auth_method": auth_method}
    )

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        role="patient",
        patient_id=target_patient_id,
        user_id=uid
    )


@router.get("/me", response_model=AuthenticatedUser)
def get_me(current_user: AuthenticatedUser = Depends(get_current_user)):
    """Return the profile and permissions of the currently authenticated user."""
    return current_user
