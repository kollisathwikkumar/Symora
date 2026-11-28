from typing import Optional
from pydantic import BaseModel, Field


class VoiceTranscriptionResponse(BaseModel):
    success: bool
    transcript: str
    translated_transcript: Optional[str] = None
    detected_language: Optional[str] = None
    language: Optional[str] = None
    language_name: Optional[str] = None
    message: Optional[str] = None


class TranslationRequest(BaseModel):
    text: str = Field(
        ...,
        min_length=1,
        max_length=5000,
        description="Text to translate (max 5,000 characters)"
    )
    src_lang: Optional[str] = Field(
        None,
        pattern=r"^(auto|[a-z]{3}_[A-Z][a-z]{3})$",
        description="Source Indic language code (e.g. 'tel_Telu', 'hin_Deva') or 'auto' (SYM-VULN-12)"
    )


class TranslationResponse(BaseModel):
    success: bool
    translated_text: str
    detected_language: str
    detected_language_name: str
    original_text: str
    message: Optional[str] = None
