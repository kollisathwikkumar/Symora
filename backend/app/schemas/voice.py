from typing import Optional
from pydantic import BaseModel


class VoiceTranscriptionResponse(BaseModel):
    success: bool
    transcript: str
    translated_transcript: Optional[str] = None
    detected_language: Optional[str] = None
    language: Optional[str] = None
    language_name: Optional[str] = None
    message: Optional[str] = None


class TranslationRequest(BaseModel):
    text: str
    src_lang: Optional[str] = None


class TranslationResponse(BaseModel):
    success: bool
    translated_text: str
    detected_language: str
    detected_language_name: str
    original_text: str
    message: Optional[str] = None
