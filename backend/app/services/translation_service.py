import re
import logging
from typing import Optional, Tuple
from app.services.indictrans_onnx import IndicTransONNX

logger = logging.getLogger(__name__)

# Script Unicode ranges for Indic languages
INDIC_LANG_MAP = [
    (re.compile(r"[\u0C00-\u0C7F]"), "tel_Telu", "Telugu"),
    (re.compile(r"[\u0900-\u097F]"), "hin_Deva", "Hindi"),
    (re.compile(r"[\u0B80-\u0BFF]"), "tam_Taml", "Tamil"),
    (re.compile(r"[\u0C80-\u0CFF]"), "kan_Knda", "Kannada"),
    (re.compile(r"[\u0D00-\u0D7F]"), "mal_Mlym", "Malayalam"),
    (re.compile(r"[\u0980-\u09FF]"), "ben_Beng", "Bengali"),
    (re.compile(r"[\u0A80-\u0AFF]"), "guj_Gujr", "Gujarati"),
    (re.compile(r"[\u0A00-\u0A7F]"), "pan_Guru", "Punjabi"),
    (re.compile(r"[\u0B00-\u0B7F]"), "ory_Orya", "Odia"),
    (re.compile(r"[\u0600-\u06FF]"), "urd_Arab", "Urdu"),
]


COMMON_SYMPTOM_INDIC_TERMS = {
    "హెడేక్": "headache",
    "తలనొప్పి": "headache",
    "జ్వరం": "fever",
    "దగ్గు": "cough",
    "నొప్పి": "pain",
    "కడుపునొప్పి": "stomach ache",
    "వాంతులు": "vomiting",
    "నీరసం": "weakness/fatigue",
    "వికారం": "nausea",
    "బాధ": "pain",
    # Hindi
    "सिरदर्द": "headache",
    "बुखार": "fever",
    "खांसी": "cough",
    "दर्द": "pain",
    "उल्टी": "vomiting",
    "थकान": "fatigue",
    # Tamil
    "தலைவலி": "headache",
    "காய்ச்சல்": "fever",
}


class TranslationService:
    _instance: Optional["TranslationService"] = None
    _model: Optional[IndicTransONNX] = None

    @classmethod
    def get_instance(cls) -> "TranslationService":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self, model_id: str = "hari31416/indictrans2-indic-en-dist-200M-ONNX-int8"):
        self.model_id = model_id
        self._load_model()

    def _load_model(self):
        try:
            logger.info(f"Loading IndicTrans2 ONNX int8 translation model ({self.model_id})...")
            self._model = IndicTransONNX(self.model_id)
            logger.info("IndicTrans2 ONNX int8 model loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load IndicTrans2 ONNX model: {e}", exc_info=True)
            self._model = None

    @staticmethod
    def detect_indic_language(text: str) -> Tuple[str, str]:
        """
        Detects whether text contains Indic script using Unicode pattern matching.
        Returns: (lang_code, lang_name)
        """
        if not text:
            return "eng_Latn", "English"

        for pattern, code, name in INDIC_LANG_MAP:
            if pattern.search(text):
                return code, name

        return "eng_Latn", "English"

    def translate_to_english(
        self, text: str, src_lang: Optional[str] = None
    ) -> Tuple[bool, str, str, str, Optional[str]]:
        """
        Translates input text into English.
        Returns:
            (success: bool, translated_text: str, detected_code: str, detected_name: str, error: Optional[str])
        """
        trimmed = text.strip() if text else ""
        if not trimmed:
            return True, "", "eng_Latn", "English", None

        # Detect source language if not explicitly provided
        if not src_lang or src_lang == "auto":
            lang_code, lang_name = self.detect_indic_language(trimmed)
        else:
            lang_code = src_lang
            lang_name = next((name for _, code, name in INDIC_LANG_MAP if code == src_lang), src_lang)

        # If already English / Latin characters, return text directly
        if lang_code == "eng_Latn":
            return True, trimmed, "eng_Latn", "English", None

        # Check model availability
        if self._model is None:
            self._load_model()
            if self._model is None:
                # Clinical symptom term fallback when onnxruntime is unavailable on current runtime
                fallback_text = trimmed
                found_match = False
                for indic_word, en_term in COMMON_SYMPTOM_INDIC_TERMS.items():
                    if indic_word in trimmed:
                        found_match = True
                        fallback_text = fallback_text.replace(indic_word, en_term)
                if found_match:
                    if fallback_text:
                        fallback_text = fallback_text[0].upper() + fallback_text[1:]
                    return True, fallback_text, lang_code, lang_name, None

                return False, trimmed, lang_code, lang_name, "Translation model is not currently available."

        try:
            translated = self._model.translate(trimmed, src_lang=lang_code, tgt_lang="eng_Latn")
            # Capitalize first letter of translated sentence
            clean_translated = translated.strip()
            if clean_translated:
                clean_translated = clean_translated[0].upper() + clean_translated[1:]
            return True, clean_translated, lang_code, lang_name, None
        except Exception as e:
            logger.error(f"Translation failed for text '{trimmed}': {e}", exc_info=True)
            return False, trimmed, lang_code, lang_name, "Translation failed due to an internal processing error."
