import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel, Field

from app.auth import create_access_token, get_current_user, AuthenticatedUser
from app.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


class TokenRequest(BaseModel):
    role: str = Field(default="patient", description="Requested role: 'patient', 'clinician', or 'admin'")
    patient_id: Optional[uuid.UUID] = Field(default=None, description="Optional bound patient UUID")
    user_id: Optional[uuid.UUID] = Field(default=None, description="Optional user UUID")
    admin_key: Optional[str] = Field(default=None, description="Administrator key required for clinician/admin roles")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    patient_id: Optional[uuid.UUID]
    user_id: uuid.UUID


@router.post("/token", response_model=TokenResponse)
def get_auth_token(req: TokenRequest):
    """
    Issue a signed JWT authentication token for clinician or patient sessions.
    Requires administrator key for elevated roles (clinician/admin) to prevent privilege escalation (SYM-VULN-01).
    """
    default_patient_uuid = uuid.UUID(settings.DEFAULT_PATIENT_ID)
    role = req.role.lower().strip()
    if role not in ("clinician", "patient", "admin"):
        role = "patient"

    # Prevent unauthenticated privilege escalation (SYM-VULN-01)
    if role in ("clinician", "admin"):
        is_dev_env = getattr(settings, "ENVIRONMENT", "development").lower() in ("development", "test", "testing")
        valid_admin_keys = [settings.JWT_SECRET]
        if is_dev_env and getattr(settings, "DEV_AUTH_TOKEN", None):
            valid_admin_keys.append(settings.DEV_AUTH_TOKEN)

        if not req.admin_key or req.admin_key not in valid_admin_keys:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Unauthorized privilege escalation: minting '{role}' token requires valid administrator credentials."
            )

    patient_id = req.patient_id or (default_patient_uuid if role == "patient" else None)
    uid = req.user_id or patient_id or default_patient_uuid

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


@router.get("/me", response_model=AuthenticatedUser)
def get_me(current_user: AuthenticatedUser = Depends(get_current_user)):
    """Return the profile and permissions of the currently authenticated user."""
    return current_user
