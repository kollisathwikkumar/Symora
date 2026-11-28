import uuid
from fastapi import status


def test_get_patients(client, test_patient):
    response = client.get("/api/patients")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert isinstance(data, list)
    assert any(p["id"] == str(test_patient.id) for p in data)


def test_get_single_patient(client, test_patient):
    response = client.get(f"/api/patients/{test_patient.id}")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["id"] == str(test_patient.id)
    assert data["name"] == "Test Patient"


def test_create_patient(client):
    new_name = "Sarah Connor"
    res = client.post("/api/patients", json={"name": new_name})
    assert res.status_code == status.HTTP_201_CREATED
    data = res.json()
    assert data["name"] == new_name
    assert "id" in data
    patient_id = data["id"]

    # Verify retrieval
    get_res = client.get(f"/api/patients/{patient_id}")
    assert get_res.status_code == status.HTTP_200_OK
    assert get_res.json()["name"] == new_name


def test_create_patient_whitespace_name(client):
    res = client.post("/api/patients", json={"name": "   "})
    assert res.status_code == 422
    data = res.json()
    assert data["success"] is False
    assert "whitespace" in data["message"].lower() or "empty" in data["message"].lower()


def test_get_nonexistent_patient(client):
    non_existent_id = uuid.uuid4()
    response = client.get(f"/api/patients/{non_existent_id}")
    assert response.status_code == status.HTTP_404_NOT_FOUND


def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["status"] == "online"
    assert data["database"] == "healthy"
