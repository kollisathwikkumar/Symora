from fastapi import APIRouter, File, UploadFile, status, HTTPException
from app.schemas.voice import VoiceTranscriptionResponse
from app.services.transcription_service import TranscriptionService

router = APIRouter(prefix="/voice", tags=["Voice"])


@router.post("/transcribe", response_model=VoiceTranscriptionResponse)
async def transcribe_audio(
    file: UploadFile = File(...)
):
    """
    Transcribe audio recorded from the microphone using the local SraVaani model.
    Accepts 16kHz WAV or supported audio format.
    Returns structured transcript and status.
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

        return VoiceTranscriptionResponse(
            success=True,
            transcript=transcript,
            language=lang,
            message="Transcription completed successfully."
        )
    except Exception as e:
        return VoiceTranscriptionResponse(
            success=False,
            transcript="",
            message=f"Server error during voice transcription: {str(e)}"
        )
