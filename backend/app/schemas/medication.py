import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class MedicationBase(BaseModel):
    name: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Medication name or treatment product consumed"
    )
    dosage: Optional[str] = Field(
        None,
        max_length=100,
        description="Dosage strength or amount (e.g. 500mg, 1 tablet, 10ml)"
    )
    frequency: Optional[str] = Field(
        None,
        max_length=100,
        description="Administration frequency (e.g. Once daily, Twice a day, Every 6 hours, As needed)"
    )
    duration: Optional[str] = Field(
        None,
        max_length=100,
        description="Duration of consumption (e.g. 3 days, Past week, Ongoing)"
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Medication name cannot be empty.")
        return v.strip()

    @field_validator("dosage", "frequency", "duration")
    @classmethod
    def clean_optional_strings(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            stripped = v.strip()
            return stripped if stripped else None
        return None


class MedicationCreate(MedicationBase):
    pass


class MedicationResponse(MedicationBase):
    id: uuid.UUID
    symptom_id: uuid.UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
