import uuid
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ReminderBase(BaseModel):
    medicine_name: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Name of the medicine or treatment"
    )
    dosage: Optional[str] = Field(
        None,
        max_length=100,
        description="Dosage specification (e.g. '500 mg', '1 tablet', '2 drops')"
    )
    reminder_time: datetime = Field(
        ...,
        description="Scheduled ISO datetime when medicine should be consumed"
    )
    frequency: str = Field(
        default="once",
        max_length=50,
        description="Frequency: 'once', 'daily', 'twice_daily', 'morning_evening', 'weekly'"
    )
    instructions: Optional[str] = Field(
        None,
        max_length=1000,
        description="Special instructions (e.g. 'Take with water after lunch')"
    )
    is_active: bool = Field(
        default=True,
        description="Whether the reminder is active or has been completed/dismissed"
    )

    @field_validator("medicine_name")
    @classmethod
    def validate_medicine_name(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Medicine name cannot be empty.")
        clean = v.strip()
        if len(clean) > 255:
            raise ValueError("Medicine name cannot exceed 255 characters.")
        return clean

    @field_validator("frequency")
    @classmethod
    def validate_frequency(cls, v: str) -> str:
        if not v or not v.strip():
            return "once"
        clean = v.strip().lower()
        valid = {"once", "daily", "twice_daily", "morning_evening", "weekly", "as_needed"}
        if clean not in valid and len(clean) > 50:
            raise ValueError("Frequency exceeds maximum length of 50 characters.")
        return clean


class ReminderCreate(ReminderBase):
    patient_id: uuid.UUID = Field(
        ...,
        description="Target patient UUID for tenant isolation"
    )


class ReminderUpdate(BaseModel):
    medicine_name: Optional[str] = Field(None, max_length=255)
    dosage: Optional[str] = Field(None, max_length=100)
    reminder_time: Optional[datetime] = None
    frequency: Optional[str] = Field(None, max_length=50)
    instructions: Optional[str] = Field(None, max_length=1000)
    is_active: Optional[bool] = None

    @field_validator("medicine_name")
    @classmethod
    def validate_medicine_name(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            clean = v.strip()
            if not clean:
                raise ValueError("Medicine name cannot be empty or whitespace only.")
            if len(clean) > 255:
                raise ValueError("Medicine name cannot exceed 255 characters.")
            return clean
        return v


class ReminderResponse(ReminderBase):
    id: uuid.UUID
    patient_id: uuid.UUID
    created_at: datetime
    qr_data: Optional[str] = Field(
        None,
        description="Pre-formatted JSON payload for generating QR codes directly"
    )

    model_config = ConfigDict(from_attributes=True)


class ReminderCreateResponse(BaseModel):
    success: bool
    message: str
    data: ReminderResponse
