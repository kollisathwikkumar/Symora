import uuid
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, ConfigDict, field_validator


class SymptomBase(BaseModel):
    symptom_description: str
    severity: int
    original_transcript: Optional[str] = None
    detected_language: Optional[str] = None


class SymptomCreate(SymptomBase):
    patient_id: uuid.UUID
    timestamp: Optional[datetime] = None

    @field_validator("symptom_description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Symptom description cannot be empty or whitespace only.")
        return v.strip()

    @field_validator("severity")
    @classmethod
    def validate_severity(cls, v: int) -> int:
        if not isinstance(v, int) or isinstance(v, bool):
            raise ValueError("Severity must be an integer.")
        if v < 1 or v > 10:
            raise ValueError("Severity must be between 1 and 10.")
        return v

    @field_validator("timestamp")
    @classmethod
    def validate_timestamp(cls, v: Optional[datetime]) -> Optional[datetime]:
        if v is not None and v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v


class SymptomResponse(BaseModel):
    id: uuid.UUID
    patient_id: uuid.UUID
    symptom_description: str
    severity: int
    timestamp: datetime
    created_at: datetime
    original_transcript: Optional[str] = None
    detected_language: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class SymptomCreateResponse(BaseModel):
    success: bool = True
    message: str = "Symptom recorded successfully"
    data: SymptomResponse
