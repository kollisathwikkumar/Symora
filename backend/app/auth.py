import os
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any
try:
    import jwt
    if not hasattr(jwt, "encode") or not hasattr(jwt, "decode"):
        jwt = None
        class PyJWTError(Exception):
            pass
    else:
        PyJWTError = jwt.PyJWTError
except ImportError:
    jwt = None
    class PyJWTError(Exception):
        pass
from fastapi import Depends, HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field

from app.config import settings

security_bearer = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    user_id: uuid.UUID
    role: str = Field(default="patient", description="Role: 'patient', 'clinician', or 'admin'")
    patient_id: Optional[uuid.UUID] = Field(default=None, description="Bound patient ID if role is patient")
    email: Optional[str] = None
    is_isolated: bool = False


def get_jwt_secret() -> str:
    """Return JWT secret from settings or environment."""
    return getattr(settings, "JWT_SECRET", "symora-secure-jwt-secret-key-change-in-production-2026")


def create_access_token(
    user_id: uuid.UUID,
    role: str = "patient",
    patient_id: Optional[uuid.UUID] = None,
    expires_delta: Optional[timedelta] = None,
    extra_claims: Optional[Dict[str, Any]] = None,
) -> str:
    """Generate signed JWT access token."""
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(hours=24))
    payload: Dict[str, Any] = {
        "sub": str(user_id),
        "role": role,
        "patient_id": str(patient_id) if patient_id else (str(user_id) if role == "patient" else None),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "iss": "symora-health-auth",
        "aud": "authenticated"
    }
    if extra_claims:
        payload.update(extra_claims)

    if jwt is None:
        raise RuntimeError(
            "PyJWT is required for generating access tokens. Please install: pip install pyjwt>=2.8.0"
        )

    token = jwt.encode(payload, get_jwt_secret(), algorithm="HS256")
    return token


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security_bearer),
) -> AuthenticatedUser:
    """
    Authenticate request via Bearer token (JWT or development token).
    Enforces authentication on all protected medical endpoints.
    """
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Missing Bearer token in Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials.strip()

    # Support development and testing tokens strictly in development/test environments (SYM-VULN-02)
    is_dev_env = getattr(settings, "ENVIRONMENT", "development").lower() in ("development", "test", "testing")
    if is_dev_env:
        dev_token = getattr(settings, "DEV_AUTH_TOKEN", None)
        if dev_token and token == dev_token:
            default_id = uuid.UUID(settings.DEFAULT_PATIENT_ID)
            return AuthenticatedUser(
                user_id=default_id,
                role="clinician",
                patient_id=default_id,
                email="clinician@symora.health"
            )

        if token == "dev-clinician-token":
            default_id = uuid.UUID(settings.DEFAULT_PATIENT_ID)
            return AuthenticatedUser(
                user_id=default_id,
                role="clinician",
                patient_id=default_id,
                email="clinician@symora.health"
            )

        if token == "dev-patient-token":
            default_id = uuid.UUID(settings.DEFAULT_PATIENT_ID)
            return AuthenticatedUser(
                user_id=default_id,
                role="patient",
                patient_id=default_id,
                email="patient@symora.health"
            )

    if jwt is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="JWT library (PyJWT) is not available on this server. Please install 'pyjwt>=2.8.0'.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Decode and verify JWT
    try:
        # First attempt with application JWT secret
        payload = jwt.decode(
            token,
            get_jwt_secret(),
            algorithms=["HS256"],
            options={"verify_signature": True, "verify_exp": True, "verify_aud": False},
        )
        # Verify issuer & audience for Symora tokens (SYM-SEC-103)
        iss = payload.get("iss")
        if iss and iss != "symora-health-auth":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid token issuer: '{iss}'.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        aud = payload.get("aud")
        if aud and aud not in ("authenticated", "symora-api"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid token audience: '{aud}'.",
                headers={"WWW-Authenticate": "Bearer"},
            )
    except HTTPException:
        raise
    except PyJWTError:
        # Also try decoding Supabase Anon / Service JWT if configured
        supabase_secret = getattr(settings, "SUPABASE_JWT_SECRET", None)
        if supabase_secret:
            try:
                payload = jwt.decode(
                    token,
                    supabase_secret,
                    algorithms=["HS256"],
                    options={"verify_signature": True, "verify_exp": True, "verify_aud": False},
                )
            except PyJWTError:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid or expired authentication token.",
                    headers={"WWW-Authenticate": "Bearer"},
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token.",
                headers={"WWW-Authenticate": "Bearer"},
            )

    sub = payload.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing subject (sub) claim.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user_uuid = uuid.UUID(str(sub))
    except ValueError:
        # Generate stable UUID from string if needed
        user_uuid = uuid.uuid5(uuid.NAMESPACE_DNS, str(sub))

    role = payload.get("role", "patient")
    # Security (SYM-SEC-101): NEVER trust user_metadata for role claims as clients can modify it.
    # Only trusted app_metadata set by Supabase service_role is checked.
    app_metadata = payload.get("app_metadata", {})
    if isinstance(app_metadata, dict) and "role" in app_metadata:
        role = app_metadata.get("role", role)

    patient_id_claim = payload.get("patient_id") or (app_metadata.get("patient_id") if isinstance(app_metadata, dict) else None)
    parsed_patient_id = None
    if patient_id_claim:
        try:
            parsed_patient_id = uuid.UUID(str(patient_id_claim))
        except ValueError:
            parsed_patient_id = None
    elif role == "patient":
        parsed_patient_id = user_uuid

    return AuthenticatedUser(
        user_id=user_uuid,
        role=role,
        patient_id=parsed_patient_id,
        email=payload.get("email"),
        is_isolated=bool(payload.get("isolated", False))
    )


def verify_patient_access(
    patient_id: uuid.UUID,
    current_user: AuthenticatedUser,
) -> None:
    """
    Tenant isolation & IDOR / BOLA defense:
    Verifies that the authenticated caller has authorization to access or mutate
    health records for the specified patient_id.
    - Clinicians and administrators can access any patient.
    - Patient users are strictly isolated to their own patient_id.
    """
    if current_user.role in ("clinician", "admin", "service_role"):
        return

    # Patient users may only access their assigned patient_id
    if current_user.patient_id and current_user.patient_id == patient_id:
        return

    if current_user.user_id == patient_id:
        return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=f"Access forbidden: You do not have permission to view or modify health records for patient '{patient_id}'."
    )
