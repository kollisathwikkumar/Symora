import uuid
import time
from fastapi import status


def test_patient_analytics_empty(client, test_patient):
    response = client.get(f"/api/patients/{test_patient.id}/analytics")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["total_entries"] == 0
    assert data["average_severity"] is None
    assert data["highest_severity"] is None
    assert data["lowest_severity"] is None
    assert data["recorded_days_count"] == 0
    assert data["daily_averages"] == []


def test_patient_analytics_with_entries(client, test_patient):
    client.post(
        "/api/symptoms",
        json={
            "patient_id": str(test_patient.id),
            "symptom_description": "Morning headache",
            "severity": 4
        }
    )
    time.sleep(0.005)
    client.post(
        "/api/symptoms",
        json={
            "patient_id": str(test_patient.id),
            "symptom_description": "Evening headache",
            "severity": 8
        }
    )

    response = client.get(f"/api/patients/{test_patient.id}/analytics?days=30")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["total_entries"] == 2
    assert data["average_severity"] == 6.0  # (4 + 8) / 2
    assert data["highest_severity"] == 8
    assert data["lowest_severity"] == 4
    assert data["recorded_days_count"] == 1
    assert len(data["daily_averages"]) == 1
    assert data["daily_averages"][0]["average_severity"] == 6.0
    assert data["daily_averages"][0]["entry_count"] == 2


def test_patient_analytics_nonexistent(client):
    non_existent_id = uuid.uuid4()
    response = client.get(f"/api/patients/{non_existent_id}/analytics")
    assert response.status_code == status.HTTP_404_NOT_FOUND
