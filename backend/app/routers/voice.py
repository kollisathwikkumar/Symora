from fastapi import APIRouter, File, UploadFile, status, HTTPException
from app.schemas.voice import (
    VoiceTranscriptionResponse,
    TranslationRequest,
    TranslationResponse,
)
from app.services.transcription_service import TranscriptionService
from app.services.translation_service import TranslationService

router = APIRouter(prefix="/voice", tags=["Voice"])


@router.post("/transcribe", response_model=VoiceTranscriptionResponse)
async def transcribe_audio(
    file: UploadFile = File(...)
):
    """
    Transcribe audio recorded from the microphone using the local SraVaani model,
    and automatically translate any Indic speech (e.g. Telugu) to English via IndicTrans2.
    """
    if not file:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No audio file provided in request."
        )

    try:
        content = await file.read()
        if len(content) == 0:
            return VoiceTranscriptionResponse(
                success=False,
                transcript="",
                message="Audio file is empty."
            )

        service = TranscriptionService.get_instance()
        success, transcript, lang, err = service.transcribe_audio_bytes(
            audio_bytes=content,
            filename=file.filename or "audio.wav"
        )

        if not success:
            return VoiceTranscriptionResponse(
                success=False,
                transcript="",
                message=err or "Transcription failed."
            )

        # Run IndicTrans2 translation to English
        translated_text = transcript
        lang_code = lang or "eng_Latn"
        lang_name = "English"

        try:
            translator = TranslationService.get_instance()
            t_ok, t_text, t_code, t_name, _ = translator.translate_to_english(transcript)
            if t_ok and t_text:
                translated_text = t_text
                lang_code = t_code
                lang_name = t_name
        except Exception:
            pass

        return VoiceTranscriptionResponse(
            success=True,
            transcript=transcript,
            translated_transcript=translated_text,
            detected_language=lang_code,
            language=lang_code,
            language_name=lang_name,
            message="Transcription and translation completed successfully."
        )
    except Exception as e:
        return VoiceTranscriptionResponse(
            success=False,
            transcript="",
            message=f"Server error during voice transcription: {str(e)}"
        )


@router.post("/translate", response_model=TranslationResponse)
async def translate_text(req: TranslationRequest):
    """
    Translate Indic text (e.g. Telugu, Hindi, Tamil) into English using
    the IndicTrans2 ONNX int8 model (hari31416/indictrans2-indic-en-dist-200M-ONNX-int8).
    """
    trimmed = req.text.strip() if req.text else ""
    if not trimmed:
        return TranslationResponse(
            success=True,
            translated_text="",
            detected_language="eng_Latn",
            detected_language_name="English",
            original_text="",
            message="No text provided to translate."
        )

    try:
        translator = TranslationService.get_instance()
        success, translated, lang_code, lang_name, err = translator.translate_to_english(
            trimmed, src_lang=req.src_lang
        )

        return TranslationResponse(
            success=success,
            translated_text=translated,
            detected_language=lang_code,
            detected_language_name=lang_name,
            original_text=trimmed,
            message=err or "Translation completed successfully."
        )
    except Exception as e:
        return TranslationResponse(
            success=False,
            translated_text=trimmed,
            detected_language="unknown",
            detected_language_name="Unknown",
            original_text=trimmed,
            message=f"Translation error: {str(e)}"
        )
