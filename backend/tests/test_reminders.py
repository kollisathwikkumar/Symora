import json
import uuid
from datetime import datetime, timezone, timedelta
import pytest
from fastapi import status

from app.auth import create_access_token


class TestRemindersApi:
    """Test suite for medication reminders, QR serialization, and iCalendar export."""

    def test_create_reminder_success(self, client, test_patient):
        reminder_time = (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()
        payload = {
            "patient_id": str(test_patient.id),
            "medicine_name": "Paracetamol",
            "dosage": "500 mg",
            "reminder_time": reminder_time,
            "frequency": "daily",
            "instructions": "Take after meals with warm water",
            "is_active": True,
        }

        res = client.post("/api/reminders", json=payload)
        assert res.status_code == status.HTTP_201_CREATED
        data = res.json()
        assert data["success"] is True
        reminder = data["data"]
        assert reminder["medicine_name"] == "Paracetamol"
        assert reminder["dosage"] == "500 mg"
        assert reminder["frequency"] == "daily"
        assert reminder["is_active"] is True
        assert "qr_data" in reminder
        assert reminder["qr_data"] is not None

        # Verify parsed QR data
        qr_obj = json.loads(reminder["qr_data"])
        assert qr_obj["symora_action"] == "set_reminder"
        assert qr_obj["medicine_name"] == "Paracetamol"
        assert qr_obj["dosage"] == "500 mg"
        assert qr_obj["patient_id"] == str(test_patient.id)

    def test_get_reminders_list(self, client, test_patient):
        now = datetime.now(timezone.utc)
        for i in range(3):
            client.post("/api/reminders", json={
                "patient_id": str(test_patient.id),
                "medicine_name": f"Medicine {i+1}",
                "dosage": f"{100*(i+1)} mg",
                "reminder_time": (now + timedelta(hours=i+1)).isoformat(),
                "frequency": "daily",
            })

        res = client.get(f"/api/reminders?patient_id={test_patient.id}")
        assert res.status_code == status.HTTP_200_OK
        reminders = res.json()
        assert len(reminders) == 3
        assert reminders[0]["medicine_name"] == "Medicine 1"

    def test_get_reminders_missing_patient_id_rejected(self, client):
        res = client.get("/api/reminders")
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        assert "patient_id query parameter is required" in res.json()["detail"]

    def test_toggle_reminder_active(self, client, test_patient):
        now = datetime.now(timezone.utc)
        create_res = client.post("/api/reminders", json={
            "patient_id": str(test_patient.id),
            "medicine_name": "Amoxicillin",
            "dosage": "250 mg",
            "reminder_time": (now + timedelta(hours=1)).isoformat(),
            "frequency": "once",
            "is_active": True,
        })
        rem_id = create_res.json()["data"]["id"]

        # Toggle to inactive
        toggle_res = client.post(f"/api/reminders/{rem_id}/toggle")
        assert toggle_res.status_code == status.HTTP_200_OK
        assert toggle_res.json()["is_active"] is False

        # Toggle back to active
        toggle_res2 = client.post(f"/api/reminders/{rem_id}/toggle")
        assert toggle_res2.status_code == status.HTTP_200_OK
        assert toggle_res2.json()["is_active"] is True

    def test_delete_reminder_success(self, client, test_patient):
        now = datetime.now(timezone.utc)
        create_res = client.post("/api/reminders", json={
            "patient_id": str(test_patient.id),
            "medicine_name": "Ibuprofen",
            "dosage": "400 mg",
            "reminder_time": (now + timedelta(hours=3)).isoformat(),
        })
        rem_id = create_res.json()["data"]["id"]

        # Delete
        del_res = client.delete(f"/api/reminders/{rem_id}")
        assert del_res.status_code == status.HTTP_200_OK
        assert del_res.json()["success"] is True

        # Verify not found
        get_res = client.get(f"/api/reminders/{rem_id}")
        assert get_res.status_code == status.HTTP_404_NOT_FOUND

    def test_download_reminder_ics(self, client, test_patient):
        reminder_time = datetime(2026, 12, 1, 9, 30, tzinfo=timezone.utc)
        create_res = client.post("/api/reminders", json={
            "patient_id": str(test_patient.id),
            "medicine_name": "Cetirizine",
            "dosage": "10 mg",
            "reminder_time": reminder_time.isoformat(),
            "frequency": "daily",
            "instructions": "Take before bed",
        })
        rem_id = create_res.json()["data"]["id"]

        ics_res = client.get(f"/api/reminders/{rem_id}/calendar.ics")
        assert ics_res.status_code == status.HTTP_200_OK
        assert ics_res.headers["content-type"].startswith("text/calendar")
        assert "attachment" in ics_res.headers["content-disposition"]
        text = ics_res.text
        assert "BEGIN:VCALENDAR" in text
        assert "SUMMARY:Medication: Cetirizine (10 mg)" in text
        assert "RRULE:FREQ=DAILY" in text
        assert "BEGIN:VALARM" in text
        assert "END:VCALENDAR" in text

    def test_tenant_isolation_patient_cannot_access_others_reminders(
        self,
        unauthed_client,
        test_patient,
        second_patient
    ):
        token_patient1 = create_access_token(
            user_id=test_patient.id,
            role="patient",
            patient_id=test_patient.id
        )
        token_patient2 = create_access_token(
            user_id=second_patient.id,
            role="patient",
            patient_id=second_patient.id
        )

        # Patient 2 creates a reminder
        now = datetime.now(timezone.utc)
        res_create = unauthed_client.post(
            "/api/reminders",
            headers={"Authorization": f"Bearer {token_patient2}"},
            json={
                "patient_id": str(second_patient.id),
                "medicine_name": "Confidential Med",
                "reminder_time": (now + timedelta(hours=1)).isoformat(),
            }
        )
        assert res_create.status_code == status.HTTP_201_CREATED
        p2_rem_id = res_create.json()["data"]["id"]

        # Patient 1 attempts to query Patient 2's reminders -> 403 Forbidden
        res_list = unauthed_client.get(
            f"/api/reminders?patient_id={second_patient.id}",
            headers={"Authorization": f"Bearer {token_patient1}"}
        )
        assert res_list.status_code == status.HTTP_403_FORBIDDEN

        # Patient 1 attempts to get Patient 2's reminder by ID -> 403 Forbidden
        res_get = unauthed_client.get(
            f"/api/reminders/{p2_rem_id}",
            headers={"Authorization": f"Bearer {token_patient1}"}
        )
        assert res_get.status_code == status.HTTP_403_FORBIDDEN

        # Patient 1 attempts to toggle Patient 2's reminder -> 403 Forbidden
        res_toggle = unauthed_client.post(
            f"/api/reminders/{p2_rem_id}/toggle",
            headers={"Authorization": f"Bearer {token_patient1}"}
        )
        assert res_toggle.status_code == status.HTTP_403_FORBIDDEN

        # Patient 1 attempts to delete Patient 2's reminder -> 403 Forbidden
        res_del = unauthed_client.delete(
            f"/api/reminders/{p2_rem_id}",
            headers={"Authorization": f"Bearer {token_patient1}"}
        )
        assert res_del.status_code == status.HTTP_403_FORBIDDEN

    def test_validation_empty_medicine_name_rejected(self, client, test_patient):
        now = datetime.now(timezone.utc)
        res = client.post("/api/reminders", json={
            "patient_id": str(test_patient.id),
            "medicine_name": "   ",
            "reminder_time": now.isoformat(),
        })
        assert res.status_code in (422, status.HTTP_422_UNPROCESSABLE_ENTITY)
