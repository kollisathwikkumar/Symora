import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class PatientCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    id: Optional[uuid.UUID] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        if not trimmed:
            raise ValueError("Patient name cannot be empty or whitespace only.")
        if len(trimmed) > 200:
            raise ValueError("Patient name cannot exceed 200 characters.")
        return trimmed


class PatientResponse(BaseModel):
    id: uuid.UUID
    name: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PatientCreateResponse(PatientResponse):
    """Returned upon patient creation with one-time plaintext access key for authentication."""
    access_key: Optional[str] = Field(default=None, description="One-time plaintext access key for patient login")
