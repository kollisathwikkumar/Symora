import io
import os
import tempfile
import logging
import soundfile as sf
from fastapi import APIRouter, File, UploadFile, Depends, status, HTTPException
from app.auth import get_current_user, AuthenticatedUser
from app.schemas.voice import (
    VoiceTranscriptionResponse,
    TranslationRequest,
    TranslationResponse,
)
from app.services.transcription_service import TranscriptionService
from app.services.translation_service import TranslationService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/voice", tags=["Voice"])

# Maximum allowed audio upload size: 25 MB
MAX_AUDIO_FILE_SIZE = 25 * 1024 * 1024
# Maximum allowed audio duration: 90 seconds (SYM-SEC-04 OOM bomb prevention)
MAX_AUDIO_DURATION_SECONDS = 90.0
ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".m4a", ".ogg", ".flac", ".webm", ".aac"}


def validate_audio_container_and_duration(content: bytes, filename: str) -> float:
    """
    Validate audio container signature (magic bytes) and duration to guard against
    decompression bombs and corrupt memory allocation (SYM-SEC-04, SYM-VULN-07).
    """
    if len(content) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid audio payload: file too small to contain valid audio container headers."
        )

    # 1. Magic byte verification
    is_valid_magic = False
    # WAV: RIFF....WAVE
    if content[:4] == b"RIFF" and len(content) >= 12 and content[8:12] == b"WAVE":
        is_valid_magic = True
    # MP3: ID3 or frame sync
    elif content[:3] == b"ID3" or (content[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2", b"\xff\xfa")):
        is_valid_magic = True
    # OGG: OggS
    elif content[:4] == b"OggS":
        is_valid_magic = True
    # FLAC: fLaC
    elif content[:4] == b"fLaC":
        is_valid_magic = True
    # WebM / MKV
    elif content[:4] == b"\x1a\x45\xdf\xa3":
        is_valid_magic = True
    # AAC: ADTS frame sync
    elif content[:2] in (b"\xff\xf1", b"\xff\xf9"):
        is_valid_magic = True
    # M4A / MP4: ftyp or moov box
    elif len(content) >= 8 and (content[4:8] in (b"ftyp", b"moov")):
        is_valid_magic = True

    if not is_valid_magic:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid audio format: unrecognized audio container signature (magic bytes)."
        )

    # 2. Duration inspection via soundfile
    try:
        with sf.SoundFile(io.BytesIO(content)) as snd:
            duration_sec = float(len(snd)) / float(snd.samplerate)
            if duration_sec > MAX_AUDIO_DURATION_SECONDS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Audio duration of {duration_sec:.1f} seconds exceeds maximum allowed threshold of {int(MAX_AUDIO_DURATION_SECONDS)} seconds."
                )
            return duration_sec
    except HTTPException:
        raise
    except Exception as e:
        # WebM duration fallback: enforce strict ceiling to prevent hours-long decompression bomb (SYM-VULN-07)
        if content[:4] == b"\x1a\x45\xdf\xa3":
            MAX_SAFE_WEBM_BYTES = 4 * 1024 * 1024  # 4MB (~150s at speech bitrates)
            if len(content) > MAX_SAFE_WEBM_BYTES:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Audio duration check: WebM audio payload exceeds the 90-second duration threshold."
                )
            return 0.0

        logger.warning(f"Audio container parsing error: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid audio file: audio container is corrupt or unreadable."
        )


@router.post("/transcribe", response_model=VoiceTranscriptionResponse)
async def transcribe_audio(
    file: UploadFile = File(...),
    current_user: AuthenticatedUser = Depends(get_current_user)
):
    """
    Transcribe audio recorded from the microphone using the local SraVaani model,
    and automatically translate any Indic speech (e.g. Telugu) to English via IndicTrans2.
    Streams directly to disk to prevent memory exhaustion (SYM-VULN-08).
    """
    if not file:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No audio file provided in request."
        )

    # Sanitize and validate file extension
    raw_filename = file.filename or "audio.wav"
    safe_filename = os.path.basename(raw_filename)
    ext = os.path.splitext(safe_filename)[1].lower() or ".wav"

    if ext and ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format '{ext}'. Supported formats: {', '.join(sorted(ALLOWED_AUDIO_EXTENSIONS))}"
        )

    # Validate MIME type if provided
    if file.content_type and not (file.content_type.startswith("audio/") or file.content_type in ["application/octet-stream"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid content type '{file.content_type}'. Must be a valid audio MIME type."
        )

    tmp_file = tempfile.NamedTemporaryFile(suffix=ext, delete=False)
    tmp_path = tmp_file.name

    try:
        # Stream read directly to temporary disk file in 64KB chunks to prevent heap spikes (SYM-VULN-08)
        total_size = 0
        chunk_size = 64 * 1024
        header_sample = bytearray()
        first_chunk = True

        while True:
            chunk = await file.read(chunk_size)
            if not chunk:
                break

            # Fast fail on non-audio payloads before allocating disk storage (SYM-SEC-112)
            if first_chunk:
                first_chunk = False
                if len(chunk) >= 4:
                    # Check magic bytes immediately
                    is_audio = (
                        (chunk[:4] == b"RIFF") or
                        (chunk[:3] == b"ID3" or chunk[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2", b"\xff\xfa")) or
                        (chunk[:4] == b"OggS") or
                        (chunk[:4] == b"fLaC") or
                        (chunk[:4] == b"\x1a\x45\xdf\xa3") or
                        (chunk[:2] in (b"\xff\xf1", b"\xff\xf9")) or
                        (len(chunk) >= 8 and chunk[4:8] in (b"ftyp", b"moov"))
                    )
                    if not is_audio:
                        raise HTTPException(
                            status_code=status.HTTP_400_BAD_REQUEST,
                            detail="Invalid audio format: unrecognized audio container signature (magic bytes)."
                        )

            total_size += len(chunk)
            if total_size > MAX_AUDIO_FILE_SIZE:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"Audio file exceeds maximum size limit of {MAX_AUDIO_FILE_SIZE // (1024 * 1024)}MB."
                )
            if len(header_sample) < 65536:
                header_sample.extend(chunk[: 65536 - len(header_sample)])
            tmp_file.write(chunk)

        tmp_file.flush()
        tmp_file.close()

        if total_size == 0:
            return VoiceTranscriptionResponse(
                success=False,
                transcript="",
                message="Audio file is empty."
            )

        # Inspect audio container magic bytes and duration threshold (SYM-SEC-04, SYM-VULN-07)
        try:
            with sf.SoundFile(tmp_path) as snd:
                duration_sec = float(len(snd)) / float(snd.samplerate)
                if duration_sec > MAX_AUDIO_DURATION_SECONDS:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Audio duration of {duration_sec:.1f} seconds exceeds maximum allowed threshold of {int(MAX_AUDIO_DURATION_SECONDS)} seconds."
                    )
        except HTTPException:
            raise
        except Exception:
            # Fallback to header inspection
            validate_audio_container_and_duration(bytes(header_sample), safe_filename)

        service = TranscriptionService.get_instance()
        success, transcript, lang, err = service.transcribe_audio_file(tmp_path)

        if not success:
            return VoiceTranscriptionResponse(
                success=False,
                transcript="",
                message="Transcription failed. Please ensure speech is audible and retry."
            )

        # Run IndicTrans2 translation to English
        translated_text = transcript
        lang_code = lang or "eng_Latn"
        lang_name = "English"

        try:
            translator = TranslationService.get_instance()
            t_ok, t_text, t_code, t_name, t_err = translator.translate_to_english(transcript)
            if t_ok and t_text:
                translated_text = t_text
                lang_code = t_code
                lang_name = t_name
            elif t_err:
                logger.warning(f"Translation returned notice: {t_err}")
        except Exception as te:
            logger.warning(f"Voice transcription auto-translation skipped due to error: {te}", exc_info=True)

        return VoiceTranscriptionResponse(
            success=True,
            transcript=transcript,
            translated_transcript=translated_text,
            detected_language=lang_code,
            language=lang_code,
            language_name=lang_name,
            message="Transcription and translation completed successfully."
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Server error during voice transcription: {e}", exc_info=True)
        return VoiceTranscriptionResponse(
            success=False,
            transcript="",
            message="An internal server error occurred while processing audio. Please retry."
        )
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


@router.post("/translate", response_model=TranslationResponse)
async def translate_text(
    req: TranslationRequest,
    current_user: AuthenticatedUser = Depends(get_current_user)
):
    """
    Translate Indic text (e.g. Telugu, Hindi, Tamil) into English using
    the IndicTrans2 ONNX int8 model.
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

    # Input length check to prevent DoS
    if len(trimmed) > 5000:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text length exceeds maximum limit of 5,000 characters."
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
            message="Translation completed successfully." if success else "Translation service could not process the text at this time."
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Translation error: {e}", exc_info=True)
        return TranslationResponse(
            success=False,
            translated_text=trimmed,
            detected_language="unknown",
            detected_language_name="Unknown",
            original_text=trimmed,
            message="Translation failed due to an internal server error."
        )
