import json
import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.reminder import Reminder
from app.repositories.reminder_repository import ReminderRepository
from app.schemas.reminder import ReminderCreate, ReminderResponse, ReminderUpdate


class ReminderService:
    @staticmethod
    def build_qr_data(reminder: Reminder) -> str:
        """Serialize reminder into a structured JSON string suitable for QR encoding and scanning."""
        payload = {
            "symora_action": "set_reminder",
            "id": str(reminder.id),
            "patient_id": str(reminder.patient_id),
            "medicine_name": reminder.medicine_name,
            "dosage": reminder.dosage or "",
            "reminder_time": reminder.reminder_time.isoformat(),
            "frequency": reminder.frequency,
            "instructions": reminder.instructions or "",
        }
        return json.dumps(payload, separators=(',', ':'))

    @classmethod
    def to_response(cls, reminder: Reminder) -> ReminderResponse:
        qr = cls.build_qr_data(reminder)
        return ReminderResponse(
            id=reminder.id,
            patient_id=reminder.patient_id,
            medicine_name=reminder.medicine_name,
            dosage=reminder.dosage,
            reminder_time=reminder.reminder_time,
            frequency=reminder.frequency,
            instructions=reminder.instructions,
            is_active=reminder.is_active,
            created_at=reminder.created_at,
            qr_data=qr,
        )

    @classmethod
    def create_reminder(cls, db: Session, data: ReminderCreate) -> ReminderResponse:
        from app.repositories.patient_repository import PatientRepository
        patient = PatientRepository.get_by_id(db, data.patient_id)
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Cannot create reminder: Patient with id '{data.patient_id}' not found."
            )

        reminder = Reminder(
            id=uuid.uuid4(),
            patient_id=data.patient_id,
            medicine_name=data.medicine_name.strip(),
            dosage=data.dosage.strip() if data.dosage else None,
            reminder_time=data.reminder_time,
            frequency=data.frequency.strip().lower() if data.frequency else "once",
            instructions=data.instructions.strip() if data.instructions else None,
            is_active=data.is_active,
            created_at=datetime.now(timezone.utc),
        )
        saved = ReminderRepository.create(db, reminder)
        return cls.to_response(saved)

    @classmethod
    def get_reminders(
        cls,
        db: Session,
        patient_id: uuid.UUID,
        only_active: bool = False
    ) -> List[ReminderResponse]:
        reminders = ReminderRepository.get_by_patient(db, patient_id, only_active=only_active)
        return [cls.to_response(r) for r in reminders]

    @classmethod
    def get_reminder_by_id(cls, db: Session, reminder_id: uuid.UUID) -> Optional[Reminder]:
        return ReminderRepository.get_by_id(db, reminder_id)

    @classmethod
    def toggle_active(cls, db: Session, reminder_id: uuid.UUID) -> Optional[ReminderResponse]:
        reminder = ReminderRepository.get_by_id(db, reminder_id)
        if not reminder:
            return None
        reminder.is_active = not reminder.is_active
        updated = ReminderRepository.update(db, reminder)
        return cls.to_response(updated)

    @classmethod
    def update_reminder(
        cls,
        db: Session,
        reminder_id: uuid.UUID,
        data: ReminderUpdate
    ) -> Optional[ReminderResponse]:
        reminder = ReminderRepository.get_by_id(db, reminder_id)
        if not reminder:
            return None
        if data.medicine_name is not None:
            reminder.medicine_name = data.medicine_name.strip()
        if data.dosage is not None:
            reminder.dosage = data.dosage.strip() if data.dosage else None
        if data.reminder_time is not None:
            reminder.reminder_time = data.reminder_time
        if data.frequency is not None:
            reminder.frequency = data.frequency.strip().lower()
        if data.instructions is not None:
            reminder.instructions = data.instructions.strip() if data.instructions else None
        if data.is_active is not None:
            reminder.is_active = data.is_active

        updated = ReminderRepository.update(db, reminder)
        return cls.to_response(updated)

    @classmethod
    def delete_reminder(cls, db: Session, reminder_id: uuid.UUID) -> bool:
        reminder = ReminderRepository.get_by_id(db, reminder_id)
        if not reminder:
            return False
        ReminderRepository.delete(db, reminder)
        return True

    @staticmethod
    def generate_ics(reminder: Reminder) -> str:
        """Generate a standard iCalendar (.ics) format file to natively import into mobile/desktop calendars."""
        dt_start = reminder.reminder_time.strftime("%Y%m%dT%H%M%SZ")
        end_time = reminder.reminder_time + timedelta(minutes=15)
        dt_end = end_time.strftime("%Y%m%dT%H%M%SZ")
        now_str = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")

        summary = f"Medication: {reminder.medicine_name}"
        if reminder.dosage:
            summary += f" ({reminder.dosage})"

        desc = f"Reminder to consume {reminder.medicine_name}."
        if reminder.dosage:
            desc += f" Dosage: {reminder.dosage}."
        if reminder.instructions:
            desc += f" Instructions: {reminder.instructions}."

        def escape_ics(s: str) -> str:
            return s.replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\r', '').replace('\n', '\\n')

        summary = escape_ics(summary)
        desc = escape_ics(desc)

        rrule = ""
        freq_lower = reminder.frequency.lower()
        if "daily" in freq_lower or freq_lower == "morning_evening":
            rrule = "\nRRULE:FREQ=DAILY"
        elif "weekly" in freq_lower:
            rrule = "\nRRULE:FREQ=WEEKLY"

        ics_content = (
            "BEGIN:VCALENDAR\r\n"
            "VERSION:2.0\r\n"
            "PRODID:-//Symora Health//Medication Reminder//EN\r\n"
            "CALSCALE:GREGORIAN\r\n"
            "METHOD:PUBLISH\r\n"
            "BEGIN:VEVENT\r\n"
            f"UID:{reminder.id}@symora.health\r\n"
            f"DTSTAMP:{now_str}\r\n"
            f"DTSTART:{dt_start}\r\n"
            f"DTEND:{dt_end}\r\n"
            f"SUMMARY:{summary}\r\n"
            f"DESCRIPTION:{desc}{rrule}\r\n"
            "STATUS:CONFIRMED\r\n"
            "BEGIN:VALARM\r\n"
            "TRIGGER:-PT0M\r\n"
            "ACTION:DISPLAY\r\n"
            f"DESCRIPTION:Time to take {escape_ics(reminder.medicine_name)}\r\n"
            "END:VALARM\r\n"
            "END:VEVENT\r\n"
            "END:VCALENDAR\r\n"
        )
        return ics_content
