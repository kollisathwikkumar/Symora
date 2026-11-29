import uuid
from datetime import datetime, timezone, timedelta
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
    # Anchor to 2 days ago at 14:00 UTC so both timestamps are in the past and on the exact same UTC calendar day
    two_days_ago = (datetime.now(timezone.utc) - timedelta(days=2)).replace(hour=14, minute=0, second=0, microsecond=0)
    client.post(
        "/api/symptoms",
        json={
            "patient_id": str(test_patient.id),
            "symptom_description": "Morning headache",
            "severity": 4,
            "timestamp": (two_days_ago - timedelta(hours=4)).isoformat()
        }
    )
    client.post(
        "/api/symptoms",
        json={
            "patient_id": str(test_patient.id),
            "symptom_description": "Evening headache",
            "severity": 8,
            "timestamp": two_days_ago.isoformat()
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


def test_patient_trends_and_query_endpoints(client, test_patient):
    # Test /api/patients/{id}/trends alias
    res1 = client.get(f"/api/patients/{test_patient.id}/trends")
    assert res1.status_code == status.HTTP_200_OK

    # Test /api/analytics?patient_id=...
    res2 = client.get(f"/api/analytics?patient_id={test_patient.id}")
    assert res2.status_code == status.HTTP_200_OK
    assert res2.json()["patient_id"] == str(test_patient.id)

    # Test /api/trends?patient_id=...
    res3 = client.get(f"/api/trends?patient_id={test_patient.id}")
    assert res3.status_code == status.HTTP_200_OK

    # Test /api/symptoms/trends?patient_id=...
    res4 = client.get(f"/api/symptoms/trends?patient_id={test_patient.id}")
    assert res4.status_code == status.HTTP_200_OK

