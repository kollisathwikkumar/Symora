import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class PatientResponse(BaseModel):
    id: uuid.UUID
    name: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
