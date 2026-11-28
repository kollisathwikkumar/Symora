import uuid
import time
import logging
from datetime import datetime, timezone
from typing import List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.models.symptom import Symptom
from app.schemas.symptom import SymptomCreate
from app.repositories.patient_repository import PatientRepository
from app.repositories.symptom_repository import SymptomRepository

logger = logging.getLogger(__name__)


class SymptomService:
    @staticmethod
    def create_symptom(db: Session, symptom_in: SymptomCreate) -> Symptom:
        # Verify that patient exists
        patient = PatientRepository.get_by_id(db, symptom_in.patient_id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with id '{symptom_in.patient_id}' not found."
            )

        now_utc = datetime.now(timezone.utc)

        desc = symptom_in.symptom_description
        orig_transcript = symptom_in.original_transcript
        det_lang = symptom_in.detected_language or "en"

        # Auto-translate Indic descriptions if not already translated
        if not orig_transcript:
            try:
                from app.services.translation_service import TranslationService
                translator = TranslationService.get_instance()
                lang_code, _ = translator.detect_indic_language(desc)
                if lang_code != "eng_Latn":
                    success, translated, _, _, t_err = translator.translate_to_english(desc, src_lang=lang_code)
                    if success and translated:
                        orig_transcript = desc
                        desc = translated
                        det_lang = lang_code
                    elif t_err:
                        logger.warning(f"Indic translation notice: {t_err}")
            except Exception as e:
                logger.warning(f"Auto-translation skipped due to error: {e}")

        # Case 1: Client specified a custom or back-dated timestamp
        if symptom_in.timestamp is not None:
            ts = symptom_in.timestamp
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)

            symptom = Symptom(
                id=uuid.uuid4(),
                patient_id=symptom_in.patient_id,
                symptom_description=desc,
                severity=symptom_in.severity,
                original_transcript=orig_transcript,
                detected_language=det_lang,
                timestamp=ts,
                created_at=now_utc,
            )
            try:
                return SymptomRepository.create(db, symptom)
            except IntegrityError as e:
                db.rollback()
                if "uq_patient_timestamp" in str(e) or "unique constraint" in str(e).lower():
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=f"A symptom record for this patient at timestamp '{ts.isoformat()}' already exists."
                    )
                else:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Failed to record symptom due to database constraint violation."
                    )

        # Case 2: No timestamp provided by client -> server assigns current UTC timestamp
        max_retries = 3
        for attempt in range(max_retries):
            ts = datetime.now(timezone.utc)
            symptom = Symptom(
                id=uuid.uuid4(),
                patient_id=symptom_in.patient_id,
                symptom_description=desc,
                severity=symptom_in.severity,
                original_transcript=orig_transcript,
                detected_language=det_lang,
                timestamp=ts,
                created_at=ts,
            )
            try:
                created = SymptomRepository.create(db, symptom)
                return created
            except IntegrityError as e:
                db.rollback()
                if "uq_patient_timestamp" in str(e) or "unique constraint" in str(e).lower():
                    # Sleep 5ms and retry with microsecond difference
                    time.sleep(0.005)
                    if attempt == max_retries - 1:
                        raise HTTPException(
                            status_code=status.HTTP_409_CONFLICT,
                            detail="A symptom record with the exact timestamp already exists. Please retry."
                        )
                else:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Failed to record symptom due to database constraint violation."
                    )

    @staticmethod
    def get_symptoms(
        db: Session,
        patient_id: Optional[uuid.UUID] = None,
        order_asc: bool = True,
        limit: Optional[int] = None,
        offset: int = 0
    ) -> List[Symptom]:
        if patient_id is not None:
            patient = PatientRepository.get_by_id(db, patient_id)
            if not patient:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Patient with id '{patient_id}' not found."
                )
        return SymptomRepository.get_symptoms(
            db,
            patient_id=patient_id,
            order_asc=order_asc,
            limit=limit,
            offset=offset
        )

    @staticmethod
    def get_patient_symptoms(
        db: Session,
        patient_id: uuid.UUID,
        limit: Optional[int] = None,
        offset: int = 0
    ) -> List[Symptom]:
        return SymptomService.get_symptoms(
            db,
            patient_id=patient_id,
            order_asc=True,
            limit=limit,
            offset=offset
        )

    @staticmethod
    def get_recent_patient_symptoms(db: Session, patient_id: uuid.UUID, limit: int = 5) -> List[Symptom]:
        patient = PatientRepository.get_by_id(db, patient_id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Patient with id '{patient_id}' not found."
            )
        return SymptomRepository.get_recent_by_patient_id(db, patient_id, limit=limit)
