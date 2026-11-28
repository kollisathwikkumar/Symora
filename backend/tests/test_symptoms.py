import uuid
import time
from fastapi import status


def test_create_valid_symptom(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Moderate migraine on the left side of temple",
        "severity": 6
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["success"] is True
    assert data["message"] == "Symptom recorded successfully"
    assert data["data"]["symptom_description"] == "Moderate migraine on the left side of temple"
    assert data["data"]["severity"] == 6
    assert data["data"]["patient_id"] == str(test_patient.id)
    assert "timestamp" in data["data"]
    assert "id" in data["data"]


def test_create_symptom_empty_description(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "",
        "severity": 5
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    data = response.json()
    assert data["success"] is False


def test_create_symptom_whitespace_only_description(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "     ",
        "severity": 5
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    data = response.json()
    assert data["success"] is False


def test_create_symptom_severity_below_one(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Headache",
        "severity": 0
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    data = response.json()
    assert data["success"] is False


def test_create_symptom_severity_above_ten(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Headache",
        "severity": 11
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    data = response.json()
    assert data["success"] is False


def test_create_symptom_decimal_severity(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Headache",
        "severity": 6.5
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    data = response.json()
    assert data["success"] is False


def test_create_symptom_invalid_patient_id_format(client):
    payload = {
        "patient_id": "not-a-valid-uuid",
        "symptom_description": "Headache",
        "severity": 5
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_create_symptom_nonexistent_patient(client):
    non_existent_id = uuid.uuid4()
    payload = {
        "patient_id": str(non_existent_id),
        "symptom_description": "Headache",
        "severity": 5
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_404_NOT_FOUND


def test_insert_five_symptoms_and_verify_chronological_order(client, test_patient):
    """
    Insert at least 5 symptom entries for one patient.
    Verify:
    1. All 5 records are stored.
    2. All timestamps are unique.
    3. Ascending chronological order (oldest first, latest last).
    """
    descriptions = [
        "Symptom 1: Morning fatigue",
        "Symptom 2: Throbbing headache",
        "Symptom 3: Lower back pain",
        "Symptom 4: Stiff neck",
        "Symptom 5: Dizziness",
    ]
    created_ids = []
    created_timestamps = []

    for i, desc in enumerate(descriptions):
        res = client.post(
            "/api/symptoms",
            json={
                "patient_id": str(test_patient.id),
                "symptom_description": desc,
                "severity": i + 2
            }
        )
        assert res.status_code == status.HTTP_201_CREATED
        item = res.json()["data"]
        created_ids.append(item["id"])
        created_timestamps.append(item["timestamp"])
        time.sleep(0.005)  # slight delay to ensure distinct timestamps

    # Verify all 5 records are retrieved
    get_res = client.get(f"/api/patients/{test_patient.id}/symptoms")
    assert get_res.status_code == status.HTTP_200_OK
    symptoms = get_res.json()
    assert len(symptoms) == 5

    # Verify timestamps are unique
    timestamps = [s["timestamp"] for s in symptoms]
    assert len(set(timestamps)) == 5

    # Verify chronological ordering (oldest at top, latest at bottom)
    for idx in range(len(timestamps) - 1):
        assert timestamps[idx] <= timestamps[idx + 1]


def test_patient_isolation(client, test_patient, second_patient):
    """
    Verify records for different patients remain strictly isolated.
    """
    client.post(
        "/api/symptoms",
        json={
            "patient_id": str(test_patient.id),
            "symptom_description": "Patient 1 issue",
            "severity": 4
        }
    )
    client.post(
        "/api/symptoms",
        json={
            "patient_id": str(second_patient.id),
            "symptom_description": "Patient 2 issue",
            "severity": 8
        }
    )

    p1_res = client.get(f"/api/patients/{test_patient.id}/symptoms")
    p2_res = client.get(f"/api/patients/{second_patient.id}/symptoms")

    p1_symptoms = p1_res.json()
    p2_symptoms = p2_res.json()

    assert len(p1_symptoms) == 1
    assert p1_symptoms[0]["symptom_description"] == "Patient 1 issue"
    assert p1_symptoms[0]["patient_id"] == str(test_patient.id)

    assert len(p2_symptoms) == 1
    assert p2_symptoms[0]["symptom_description"] == "Patient 2 issue"
    assert p2_symptoms[0]["patient_id"] == str(second_patient.id)


def test_empty_patient_history(client, test_patient):
    """Verify empty array returned when patient has no symptoms."""
    response = client.get(f"/api/patients/{test_patient.id}/symptoms")
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == []
