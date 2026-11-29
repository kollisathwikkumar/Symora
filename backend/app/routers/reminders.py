import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status, HTTPException, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import get_current_user, verify_patient_access, AuthenticatedUser
from app.schemas.reminder import (
    ReminderCreate,
    ReminderCreateResponse,
    ReminderResponse,
    ReminderUpdate,
)
from app.services.reminder_service import ReminderService

router = APIRouter(prefix="/reminders", tags=["Reminders"])


@router.post("", response_model=ReminderCreateResponse, status_code=status.HTTP_201_CREATED)
def create_reminder(
    reminder_in: ReminderCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Schedule a new medication reminder with time, date, dosage, and frequency.
    Enforces tenant access verification on reminder_in.patient_id.
    """
    verify_patient_access(reminder_in.patient_id, current_user)
    created = ReminderService.create_reminder(db, reminder_in)
    return ReminderCreateResponse(
        success=True,
        message="Medication reminder created successfully",
        data=created
    )


@router.get("", response_model=List[ReminderResponse])
def get_reminders(
    patient_id: Optional[uuid.UUID] = Query(None, description="Patient UUID to filter reminders for"),
    only_active: bool = Query(False, description="Filter only active reminders"),
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Retrieve all medication reminders for the specified patient.
    Enforces tenant isolation by requiring patient_id and checking caller permissions.
    """
    if patient_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit patient_id query parameter is required to access reminders."
        )

    verify_patient_access(patient_id, current_user)
    return ReminderService.get_reminders(db, patient_id=patient_id, only_active=only_active)


@router.get("/{reminder_id}", response_model=ReminderResponse)
def get_reminder(
    reminder_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get single reminder entry by ID."""
    reminder = ReminderService.get_reminder_by_id(db, reminder_id)
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reminder with id '{reminder_id}' not found."
        )
    verify_patient_access(reminder.patient_id, current_user)
    return ReminderService.to_response(reminder)


@router.patch("/{reminder_id}", response_model=ReminderResponse)
def update_reminder(
    reminder_id: uuid.UUID,
    update_in: ReminderUpdate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update reminder fields or toggle active state."""
    reminder = ReminderService.get_reminder_by_id(db, reminder_id)
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reminder with id '{reminder_id}' not found."
        )
    verify_patient_access(reminder.patient_id, current_user)
    updated = ReminderService.update_reminder(db, reminder_id, update_in)
    return updated


@router.post("/{reminder_id}/toggle", response_model=ReminderResponse)
def toggle_reminder_active(
    reminder_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Toggle reminder active/inactive (e.g. Taken or Dismissed)."""
    reminder = ReminderService.get_reminder_by_id(db, reminder_id)
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reminder with id '{reminder_id}' not found."
        )
    verify_patient_access(reminder.patient_id, current_user)
    toggled = ReminderService.toggle_active(db, reminder_id)
    return toggled


@router.delete("/{reminder_id}", status_code=status.HTTP_200_OK)
def delete_reminder(
    reminder_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Permanently delete a medication reminder."""
    reminder = ReminderService.get_reminder_by_id(db, reminder_id)
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reminder with id '{reminder_id}' not found."
        )
    verify_patient_access(reminder.patient_id, current_user)
    ReminderService.delete_reminder(db, reminder_id)
    return {
        "success": True,
        "message": "Reminder deleted successfully",
        "id": str(reminder_id)
    }


@router.get("/{reminder_id}/calendar.ics")
def download_reminder_ics(
    reminder_id: uuid.UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Download standard iCalendar (.ics) file for mobile / desktop calendar sync."""
    reminder = ReminderService.get_reminder_by_id(db, reminder_id)
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reminder with id '{reminder_id}' not found."
        )
    verify_patient_access(reminder.patient_id, current_user)
    ics_text = ReminderService.generate_ics(reminder)
    import re
    safe_name = re.sub(r'[^a-zA-Z0-9_\-]', '', reminder.medicine_name.lower().replace(' ', '-'))[:40] or "medication"
    filename = f"reminder-{safe_name}.ics"
    return Response(
        content=ics_text,
        media_type="text/calendar",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
