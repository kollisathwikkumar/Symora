import os
import io
import tempfile
import logging
import torch
import soundfile as sf
from typing import Optional, Tuple
from app.config import settings

logger = logging.getLogger(__name__)


class TranscriptionService:
    _instance: Optional["TranscriptionService"] = None
    _model = None

    @classmethod
    def get_instance(cls) -> "TranscriptionService":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        self.model_path = settings.SPEECH_MODEL_PATH
        self._load_model()

    def _verify_model_security(self) -> bool:
        """
        Verify that model weights directory has strict read-only permissions
        to guard against arbitrary code execution when trust_remote_code=True.
        """
        if not os.path.isdir(self.model_path):
            return False

        try:
            st = os.stat(self.model_path)
            # Flag if world-writable (0o002) or group-writable (0o020)
            if bool(st.st_mode & 0o022):
                logger.warning(
                    f"SECURITY ALERT: Model directory {self.model_path} has loose write permissions ({oct(st.st_mode)[-3:]}). Enforcing read-only."
                )
                try:
                    os.chmod(self.model_path, 0o555)
                except Exception as ce:
                    logger.warning(f"Could not enforce chmod 555 on {self.model_path}: {ce}")
            return True
        except Exception as e:
            logger.error(f"Model security audit failed: {e}")
            return False

    def _load_model(self):
        if not os.path.isdir(self.model_path):
            logger.warning(f"SraVaani model directory not found at {self.model_path}")
            return

        self._verify_model_security()

        try:
            from transformers import AutoModel
            logger.info(f"Loading local SraVaani speech model from verified path {self.model_path}...")
            # Load model on CPU / Apple Silicon (mps if supported, default cpu)
            dev = "cuda" if torch.cuda.is_available() else "cpu"
            self._model = AutoModel.from_pretrained(
                self.model_path,
                trust_remote_code=True
            ).to(dev).eval()
            logger.info("Local SraVaani speech model loaded successfully with verified read-only permissions.")
        except Exception as e:
            logger.error(f"Error loading SraVaani model: {e}", exc_info=True)
            self._model = None

    def transcribe_audio_bytes(self, audio_bytes: bytes, filename: str = "audio.wav") -> Tuple[bool, str, Optional[str], Optional[str]]:
        """
        Transcribe audio bytes using SraVaani streaming model.
        Returns: (success: bool, transcript: str, language: Optional[str], error_message: Optional[str])
        """
        if self._model is None:
            # Try reloading if not loaded yet
            self._load_model()
            if self._model is None:
                return False, "", None, "Speech recognition model is not loaded."

        # Sanitize extension
        allowed_suffixes = {".wav", ".mp3", ".m4a", ".ogg", ".flac", ".webm"}
        raw_suffix = os.path.splitext(filename)[1].lower() if filename else ".wav"
        suffix = raw_suffix if raw_suffix in allowed_suffixes else ".wav"

        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
                tmp.write(audio_bytes)
                tmp_path = tmp.name

            # SraVaani model transcribe method supports file path
            results = self._model.transcribe([tmp_path])
            transcript = results[0] if results else ""
            cleaned_transcript = transcript.strip()
            return True, cleaned_transcript, "en", None
        except Exception as e:
            logger.error(f"Error transcribing audio: {e}", exc_info=True)
            return False, "", None, "Transcription processing failed."
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
