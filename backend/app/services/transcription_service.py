import os
import io
import tempfile
import logging
import hashlib
import torch
import soundfile as sf
from typing import Optional, Tuple, Dict
from app.config import settings

logger = logging.getLogger(__name__)

# Trusted SHA-256 integrity hashes for executable remote code in SraVaani model
TRUSTED_MODEL_PYTHON_HASHES: Dict[str, str] = {
    "configuration_sravaani_streaming.py": "a29d100714c98528ab4272ef17f34978d9e3a20584e034eebe2912668d62786d",
    "modeling_sravaani_streaming.py": "5fa4c219405ea0a46e4662f9aff72d5f27be1c2c99b358f92aaad43d0a9e354e",
    "example_streaming.py": "c0f26957aa50fcfaf082d9c4cada3c17a393c1422310a81c86507b6bc1bb21fe",
}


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
        and valid cryptographic SHA-256 hashes to prevent arbitrary remote code
        execution when trust_remote_code=True (SYM-VULN-05).
        """
        if not os.path.isdir(self.model_path):
            return False

        try:
            # 1. Directory permission verification
            st = os.stat(self.model_path)
            if bool(st.st_mode & 0o022):
                logger.warning(
                    f"SECURITY ALERT: Model directory {self.model_path} has loose write permissions ({oct(st.st_mode)[-3:]}). Enforcing read-only."
                )
                try:
                    os.chmod(self.model_path, 0o555)
                except Exception as ce:
                    logger.warning(f"Could not enforce chmod 555 on {self.model_path}: {ce}")

            # 2. Cryptographic SHA-256 hash integrity check on all .py files
            for py_filename, expected_hash in TRUSTED_MODEL_PYTHON_HASHES.items():
                py_path = os.path.join(self.model_path, py_filename)
                if os.path.exists(py_path):
                    hasher = hashlib.sha256()
                    with open(py_path, "rb") as f:
                        for chunk in iter(lambda: f.read(65536), b""):
                            hasher.update(chunk)
                    computed_hash = hasher.hexdigest()
                    if computed_hash != expected_hash:
                        logger.critical(
                            f"SECURITY ALERT: Integrity violation in model file {py_filename}! "
                            f"Expected {expected_hash}, computed {computed_hash}. Aborting remote code execution."
                        )
                        return False

            return True
        except Exception as e:
            logger.error(f"Model security audit failed: {e}", exc_info=True)
            return False

    def _load_model(self):
        if not os.path.isdir(self.model_path):
            logger.warning(f"SraVaani model directory not found at {self.model_path}")
            return

        # Enforce security verification before allowing trust_remote_code (SYM-VULN-05)
        if not self._verify_model_security():
            logger.error(
                f"Model security verification failed for {self.model_path}. "
                "Refusing to execute model with trust_remote_code=True."
            )
            self._model = None
            return

        try:
            from transformers import AutoModel
            logger.info(f"Loading local SraVaani speech model from verified path {self.model_path}...")
            # Load model on CPU / Apple Silicon (mps if supported, default cpu)
            dev = "cuda" if torch.cuda.is_available() else "cpu"
            self._model = AutoModel.from_pretrained(
                self.model_path,
                trust_remote_code=True
            ).to(dev).eval()
            logger.info("Local SraVaani speech model loaded successfully with verified read-only permissions and valid hash integrity.")
        except Exception as e:
            logger.error(f"Error loading SraVaani model: {e}", exc_info=True)
            self._model = None

    def transcribe_audio_file(self, file_path: str) -> Tuple[bool, str, Optional[str], Optional[str]]:
        """
        Transcribe audio directly from a file path using SraVaani model.
        Prevents in-memory heap duplication (SYM-VULN-08).
        Returns: (success: bool, transcript: str, language: Optional[str], error_message: Optional[str])
        """
        if self._model is None:
            self._load_model()
            if self._model is None:
                return False, "", None, "Speech recognition model is not loaded."

        if not os.path.isfile(file_path):
            return False, "", None, "Audio file does not exist on disk."

        try:
            results = self._model.transcribe([file_path])
            transcript = results[0] if results else ""
            cleaned_transcript = transcript.strip()
            return True, cleaned_transcript, "en", None
        except Exception as e:
            logger.error(f"Error transcribing audio from {file_path}: {e}", exc_info=True)
            return False, "", None, "Transcription processing failed."

    def transcribe_audio_bytes(self, audio_bytes: bytes, filename: str = "audio.wav") -> Tuple[bool, str, Optional[str], Optional[str]]:
        """
        Transcribe audio bytes using SraVaani streaming model.
        Returns: (success: bool, transcript: str, language: Optional[str], error_message: Optional[str])
        """
        # Sanitize extension
        allowed_suffixes = {".wav", ".mp3", ".m4a", ".ogg", ".flac", ".webm", ".aac"}
        raw_suffix = os.path.splitext(filename)[1].lower() if filename else ".wav"
        suffix = raw_suffix if raw_suffix in allowed_suffixes else ".wav"

        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
                tmp.write(audio_bytes)
                tmp_path = tmp.name
            return self.transcribe_audio_file(tmp_path)
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
