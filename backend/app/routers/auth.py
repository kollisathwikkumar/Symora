import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel, Field

from app.auth import create_access_token, get_current_user, AuthenticatedUser
from app.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


class TokenRequest(BaseModel):
    role: str = Field(default="clinician", description="Requested role: 'clinician' or 'patient'")
    patient_id: Optional[uuid.UUID] = Field(default=None, description="Optional bound patient UUID")
    user_id: Optional[uuid.UUID] = Field(default=None, description="Optional user UUID")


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
    Used for local application authentication and Supabase bridge.
    """
    default_patient_uuid = uuid.UUID(settings.DEFAULT_PATIENT_ID)
    uid = req.user_id or default_patient_uuid
    role = req.role.lower()
    if role not in ("clinician", "patient", "admin"):
        role = "clinician"

    patient_id = req.patient_id or default_patient_uuid if role == "patient" else None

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
