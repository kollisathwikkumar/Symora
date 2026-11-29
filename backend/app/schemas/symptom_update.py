import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class SymptomUpdateBase(BaseModel):
    health_state: str = Field(
        ...,
        description="Health progression state: improving, worsening, resolved, stable, or custom"
    )
    severity: int = Field(
        ...,
        ge=1,
        le=10,
        description="Updated severity score from 1 (mild) to 10 (very severe)"
    )
    notes: Optional[str] = Field(
        None,
        max_length=2000,
        description="Clinical notes or patient description of current progress (max 2000 characters)"
    )
    medication_name: Optional[str] = Field(
        None,
        max_length=255,
        description="Medication taken during or for this update"
    )
    medication_dosage: Optional[str] = Field(
        None,
        max_length=100,
        description="Dosage of medication taken for this update"
    )

    @field_validator("health_state")
    @classmethod
    def validate_health_state(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Health state cannot be empty.")
        clean = v.strip().lower()
        valid_states = {"improving", "worsening", "resolved", "stable", "unchanged", "cured"}
        if clean not in valid_states:
            # Allow custom string up to 50 chars if clean
            if len(clean) > 50:
                raise ValueError("Health state exceeds 50 characters.")
        return clean

    @field_validator("severity")
    @classmethod
    def validate_severity(cls, v: int) -> int:
        if not isinstance(v, int) or isinstance(v, bool):
            raise ValueError("Severity must be an integer.")
        if v < 1 or v > 10:
            raise ValueError("Severity must be between 1 and 10.")
        return v

    @field_validator("notes")
    @classmethod
    def validate_notes(cls, v: Optional[str]) -> Optional[str]:
        if v and len(v.strip()) > 2000:
            raise ValueError("Notes cannot exceed 2000 characters.")
        return v.strip() if v else None


class SymptomUpdateCreate(SymptomUpdateBase):
    timestamp: Optional[datetime] = None

    @field_validator("timestamp")
    @classmethod
    def validate_timestamp(cls, v: Optional[datetime]) -> Optional[datetime]:
        if v is not None:
            if v.tzinfo is None:
                v = v.replace(tzinfo=timezone.utc)
            max_allowed = datetime.now(timezone.utc) + timedelta(minutes=5)
            if v > max_allowed:
                raise ValueError("Health update timestamp cannot be in the future.")
        return v


class SymptomUpdateResponse(SymptomUpdateBase):
    id: uuid.UUID
    symptom_id: uuid.UUID
    timestamp: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SymptomUpdateCreateResponse(BaseModel):
    success: bool = True
    message: str = "Health update recorded successfully"
    data: SymptomUpdateResponse
