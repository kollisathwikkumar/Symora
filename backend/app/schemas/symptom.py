import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.schemas.medication import MedicationCreate, MedicationResponse
from app.schemas.symptom_update import SymptomUpdateResponse


class SymptomBase(BaseModel):
    symptom_description: str = Field(
        ...,
        min_length=1,
        max_length=2000,
        description="Clinical description of observed symptom (max 2000 characters)"
    )
    severity: int = Field(
        ...,
        ge=1,
        le=10,
        description="Validated severity score from 1 (mild) to 10 (very severe)"
    )
    original_transcript: Optional[str] = Field(
        None,
        max_length=2000,
        description="Original speech recognition transcript before translation (max 2000 characters)"
    )
    detected_language: Optional[str] = Field(
        None,
        max_length=64,
        description="Language code detected by speech or translation pipeline"
    )


class SymptomCreate(SymptomBase):
    patient_id: uuid.UUID
    timestamp: Optional[datetime] = None
    medications: Optional[List[MedicationCreate]] = Field(
        default_factory=list,
        max_length=50,
        description="List of medications consumed while experiencing this symptom (max 50)"
    )

    @field_validator("symptom_description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Symptom description cannot be empty or whitespace only.")
        stripped = v.strip()
        if len(stripped) > 2000:
            raise ValueError("Symptom description cannot exceed 2000 characters.")
        return stripped

    @field_validator("original_transcript")
    @classmethod
    def validate_original_transcript(cls, v: Optional[str]) -> Optional[str]:
        if v and len(v.strip()) > 2000:
            raise ValueError("Original transcript cannot exceed 2000 characters.")
        return v.strip() if v else None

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
        if v is not None:
            if v.tzinfo is None:
                v = v.replace(tzinfo=timezone.utc)
            max_allowed = datetime.now(timezone.utc) + timedelta(minutes=5)
            if v > max_allowed:
                raise ValueError("Symptom timestamp cannot be in the future.")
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
    medications: List[MedicationResponse] = Field(default_factory=list)
    updates: List[SymptomUpdateResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class SymptomCreateResponse(BaseModel):
    success: bool = True
    message: str = "Symptom recorded successfully"
    data: SymptomResponse
