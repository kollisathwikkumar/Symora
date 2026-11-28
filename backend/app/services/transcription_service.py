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

    def _load_model(self):
        if not os.path.isdir(self.model_path):
            logger.warning(f"SraVaani model directory not found at {self.model_path}")
            return

        try:
            from transformers import AutoModel
            logger.info(f"Loading local SraVaani speech model from {self.model_path}...")
            # Load model on CPU / Apple Silicon (mps if supported, default cpu)
            dev = "cuda" if torch.cuda.is_available() else "cpu"
            self._model = AutoModel.from_pretrained(
                self.model_path,
                trust_remote_code=True
            ).to(dev).eval()
            logger.info("Local SraVaani speech model loaded successfully.")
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

        # Write audio bytes to temporary file for soundfile / wave loader
        suffix = os.path.splitext(filename)[1] or ".wav"
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        try:
            # SraVaani model transcribe method supports file path
            results = self._model.transcribe([tmp_path])
            transcript = results[0] if results else ""
            cleaned_transcript = transcript.strip()
            return True, cleaned_transcript, "en", None
        except Exception as e:
            logger.error(f"Error transcribing audio: {e}", exc_info=True)
            return False, "", None, f"Transcription failed: {str(e)}"
        finally:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
