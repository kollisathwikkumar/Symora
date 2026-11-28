from typing import Optional
from pydantic import BaseModel


class VoiceTranscriptionResponse(BaseModel):
    success: bool
    transcript: str
    language: Optional[str] = None
    message: Optional[str] = None
