import uuid
import time
from fastapi import status

UNPROCESSABLE_STATUS = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)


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
    assert response.status_code == UNPROCESSABLE_STATUS
    data = response.json()
    assert data["success"] is False


def test_create_symptom_whitespace_only_description(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "     ",
        "severity": 5
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == UNPROCESSABLE_STATUS
    data = response.json()
    assert data["success"] is False


def test_create_symptom_severity_below_one(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Headache",
        "severity": 0
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == UNPROCESSABLE_STATUS
    data = response.json()
    assert data["success"] is False


def test_create_symptom_severity_above_ten(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Headache",
        "severity": 11
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == UNPROCESSABLE_STATUS
    data = response.json()
    assert data["success"] is False


def test_create_symptom_decimal_severity(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Headache",
        "severity": 6.5
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == UNPROCESSABLE_STATUS
    data = response.json()
    assert data["success"] is False


def test_create_symptom_invalid_patient_id_format(client):
    payload = {
        "patient_id": "not-a-valid-uuid",
        "symptom_description": "Headache",
        "severity": 5
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == UNPROCESSABLE_STATUS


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
    from datetime import datetime, timezone, timedelta
    base_time = datetime.now(timezone.utc) - timedelta(hours=5)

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
                "severity": i + 2,
                "timestamp": (base_time + timedelta(hours=i)).isoformat()
            }
        )
        assert res.status_code == status.HTTP_201_CREATED
        item = res.json()["data"]
        created_ids.append(item["id"])
        created_timestamps.append(item["timestamp"])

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


def test_create_symptom_with_client_specified_timestamp(client, test_patient):
    """Verify that client can pass a custom/back-dated timestamp."""
    from datetime import datetime, timezone, timedelta

    backdated_time = datetime.now(timezone.utc) - timedelta(days=7, hours=3)
    iso_timestamp = backdated_time.isoformat()

    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Historical back-dated migraine",
        "severity": 7,
        "timestamp": iso_timestamp,
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["success"] is True
    # Verify timestamp in response matches requested backdated time
    returned_ts = data["data"]["timestamp"]
    assert returned_ts.startswith(backdated_time.strftime("%Y-%m-%d"))

    # Also verify that when fetching patient symptoms, the record appears
    history_res = client.get(f"/api/patients/{test_patient.id}/symptoms")
    assert history_res.status_code == status.HTTP_200_OK
    items = history_res.json()
    assert len(items) == 1
    assert items[0]["symptom_description"] == "Historical back-dated migraine"


def test_create_symptom_client_timestamp_chronological_ordering(client, test_patient):
    """Verify that back-dated symptoms correctly sort chronologically before newer entries."""
    from datetime import datetime, timezone, timedelta

    base_time = datetime.now(timezone.utc)
    t1 = (base_time - timedelta(days=10)).isoformat()
    t2 = (base_time - timedelta(days=2)).isoformat()
    t3 = (base_time - timedelta(days=5)).isoformat()  # back-dated between t1 and t2

    # Insert in non-chronological order: t2 first, then t1, then t3
    client.post(
        "/api/symptoms",
        json={"patient_id": str(test_patient.id), "symptom_description": "Entry 2", "severity": 4, "timestamp": t2},
    )
    client.post(
        "/api/symptoms",
        json={"patient_id": str(test_patient.id), "symptom_description": "Entry 1", "severity": 2, "timestamp": t1},
    )
    client.post(
        "/api/symptoms",
        json={"patient_id": str(test_patient.id), "symptom_description": "Entry 3", "severity": 6, "timestamp": t3},
    )

    get_res = client.get(f"/api/patients/{test_patient.id}/symptoms")
    assert get_res.status_code == status.HTTP_200_OK
    symptoms = get_res.json()
    assert len(symptoms) == 3

    # Returned order must be ascending: Entry 1 (10 days ago), Entry 3 (5 days ago), Entry 2 (2 days ago)
    assert symptoms[0]["symptom_description"] == "Entry 1"
    assert symptoms[1]["symptom_description"] == "Entry 3"
    assert symptoms[2]["symptom_description"] == "Entry 2"


def test_create_symptom_duplicate_client_timestamp_conflict(client, test_patient):
    """Verify that duplicate client timestamp for same patient returns 409 Conflict."""
    from datetime import datetime, timezone, timedelta

    fixed_time = (datetime.now(timezone.utc) - timedelta(days=3)).isoformat()
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "First entry at timestamp",
        "severity": 5,
        "timestamp": fixed_time,
    }
    res1 = client.post("/api/symptoms", json=payload)
    assert res1.status_code == status.HTTP_201_CREATED

    res2 = client.post("/api/symptoms", json=payload)
    assert res2.status_code == status.HTTP_409_CONFLICT


def test_get_symptoms_direct_query_param(client, test_patient):
    """Verify GET /api/symptoms?patient_id=... retrieves symptoms for patient in chronological order."""
    from datetime import datetime, timezone, timedelta

    base_time = datetime.now(timezone.utc)
    t1 = (base_time - timedelta(days=2)).isoformat()
    t2 = (base_time - timedelta(days=1)).isoformat()

    client.post(
        "/api/symptoms",
        json={"patient_id": str(test_patient.id), "symptom_description": "First Direct Entry", "severity": 3, "timestamp": t1}
    )
    client.post(
        "/api/symptoms",
        json={"patient_id": str(test_patient.id), "symptom_description": "Second Direct Entry", "severity": 5, "timestamp": t2}
    )

    res = client.get(f"/api/symptoms?patient_id={test_patient.id}")
    assert res.status_code == status.HTTP_200_OK
    data = res.json()
    assert len(data) == 2
    assert data[0]["symptom_description"] == "First Direct Entry"
    assert data[1]["symptom_description"] == "Second Direct Entry"


def test_get_symptoms_direct_nonexistent_patient(client):
    """Verify GET /api/symptoms?patient_id=... returns 404 for nonexistent patient."""
    nonexistent_id = uuid.uuid4()
    res = client.get(f"/api/symptoms?patient_id={nonexistent_id}")
    assert res.status_code == status.HTTP_404_NOT_FOUND


def test_get_symptoms_pagination_limit_and_offset(client, test_patient):
    """Verify limit and offset pagination on both /api/symptoms and /api/patients/{id}/symptoms."""
    from datetime import datetime, timezone, timedelta

    base_time = datetime.now(timezone.utc)
    for i in range(5):
        ts = (base_time - timedelta(days=10 - i)).isoformat()
        client.post(
            "/api/symptoms",
            json={"patient_id": str(test_patient.id), "symptom_description": f"Page Item {i}", "severity": i + 1, "timestamp": ts}
        )

    # Full history has 5 items
    full_res = client.get(f"/api/symptoms?patient_id={test_patient.id}")
    assert full_res.status_code == status.HTTP_200_OK
    assert len(full_res.json()) == 5

    # Test limit=2, offset=0
    p1 = client.get(f"/api/symptoms?patient_id={test_patient.id}&limit=2&offset=0")
    assert p1.status_code == status.HTTP_200_OK
    p1_items = p1.json()
    assert len(p1_items) == 2
    assert p1_items[0]["symptom_description"] == "Page Item 0"
    assert p1_items[1]["symptom_description"] == "Page Item 1"

    # Test limit=2, offset=2
    p2 = client.get(f"/api/symptoms?patient_id={test_patient.id}&limit=2&offset=2")
    assert p2.status_code == status.HTTP_200_OK
    p2_items = p2.json()
    assert len(p2_items) == 2
    assert p2_items[0]["symptom_description"] == "Page Item 2"
    assert p2_items[1]["symptom_description"] == "Page Item 3"

    # Test on hierarchical endpoint /api/patients/{patient_id}/symptoms?limit=2&offset=3
    hierarchical_res = client.get(f"/api/patients/{test_patient.id}/symptoms?limit=2&offset=3")
    assert hierarchical_res.status_code == status.HTTP_200_OK
    h_items = hierarchical_res.json()
    assert len(h_items) == 2
    assert h_items[0]["symptom_description"] == "Page Item 3"
    assert h_items[1]["symptom_description"] == "Page Item 4"

    # Test offset beyond available items
    empty_p = client.get(f"/api/symptoms?patient_id={test_patient.id}&limit=10&offset=100")
    assert empty_p.status_code == status.HTTP_200_OK
    assert empty_p.json() == []


def test_create_symptom_with_single_medication(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Severe migraine and throbbing temple pain",
        "severity": 8,
        "medications": [
            {
                "name": "Ibuprofen",
                "dosage": "400mg",
                "frequency": "Twice daily",
                "duration": "3 days"
            }
        ]
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert data["success"] is True
    symptom_data = data["data"]
    assert "medications" in symptom_data
    assert len(symptom_data["medications"]) == 1

    med = symptom_data["medications"][0]
    assert med["name"] == "Ibuprofen"
    assert med["dosage"] == "400mg"
    assert med["frequency"] == "Twice daily"
    assert med["duration"] == "3 days"
    assert med["symptom_id"] == symptom_data["id"]
    assert "id" in med

    # Verify retrieval from endpoint includes medication details
    get_res = client.get(f"/api/patients/{test_patient.id}/symptoms")
    assert get_res.status_code == status.HTTP_200_OK
    symptoms = get_res.json()
    found = [s for s in symptoms if s["id"] == symptom_data["id"]]
    assert len(found) == 1
    assert len(found[0]["medications"]) == 1
    assert found[0]["medications"][0]["name"] == "Ibuprofen"
    assert found[0]["medications"][0]["dosage"] == "400mg"


def test_create_symptom_with_multiple_medications(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "High fever, chills, and productive cough",
        "severity": 7,
        "medications": [
            {
                "name": "Paracetamol",
                "dosage": "500mg",
                "frequency": "Every 6 hours",
                "duration": "5 days"
            },
            {
                "name": "Amoxicillin",
                "dosage": "250mg",
                "frequency": "Three times daily",
                "duration": "7 days"
            }
        ]
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    symptom_data = response.json()["data"]
    assert len(symptom_data["medications"]) == 2
    med_names = [m["name"] for m in symptom_data["medications"]]
    assert "Paracetamol" in med_names
    assert "Amoxicillin" in med_names


def test_create_symptom_with_empty_medication_name_rejected(client, test_patient):
    payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Stomach cramp",
        "severity": 5,
        "medications": [
            {
                "name": "   ",
                "dosage": "100mg"
            }
        ]
    }
    response = client.post("/api/symptoms", json=payload)
    assert response.status_code == UNPROCESSABLE_STATUS
    data = response.json()
    assert data["success"] is False


def test_delete_symptom_success(client, test_patient):
    # 1. Create a symptom with a medication
    create_payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Temporary migraine to be deleted",
        "severity": 5,
        "medications": [
            {
                "name": "Ibuprofen",
                "dosage": "400mg",
                "frequency": "Once",
                "duration": "1 day"
            }
        ]
    }
    create_res = client.post("/api/symptoms", json=create_payload)
    assert create_res.status_code == status.HTTP_201_CREATED
    symptom_id = create_res.json()["data"]["id"]

    # 2. Delete the symptom
    del_res = client.delete(f"/api/symptoms/{symptom_id}")
    assert del_res.status_code == status.HTTP_200_OK
    del_data = del_res.json()
    assert del_data["success"] is True
    assert del_data["id"] == symptom_id

    # 3. Verify it is no longer returned in patient symptoms list
    get_res = client.get(f"/api/symptoms?patient_id={test_patient.id}")
    assert get_res.status_code == status.HTTP_200_OK
    remaining_ids = [s["id"] for s in get_res.json()]
    assert symptom_id not in remaining_ids


def test_delete_symptom_not_found(client, test_patient):
    random_id = str(uuid.uuid4())
    del_res = client.delete(f"/api/symptoms/{random_id}")
    assert del_res.status_code == status.HTTP_404_NOT_FOUND


def test_add_symptom_update_success(client, test_patient):
    # 1. Create a symptom
    create_payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Initial severe tension headache",
        "severity": 8,
    }
    create_res = client.post("/api/symptoms", json=create_payload)
    assert create_res.status_code == status.HTTP_201_CREATED
    symptom_id = create_res.json()["data"]["id"]

    # 2. Add an update (e.g. improving after medicine)
    update_payload = {
        "health_state": "improving",
        "severity": 3,
        "notes": "Pain intensity significantly reduced after 2 hours of rest.",
        "medication_name": "Paracetamol",
        "medication_dosage": "500 mg"
    }
    update_res = client.post(f"/api/symptoms/{symptom_id}/updates", json=update_payload)
    assert update_res.status_code == status.HTTP_201_CREATED
    data = update_res.json()
    assert data["success"] is True
    assert data["data"]["symptom_id"] == symptom_id
    assert data["data"]["health_state"] == "improving"
    assert data["data"]["severity"] == 3
    assert data["data"]["notes"] == "Pain intensity significantly reduced after 2 hours of rest."
    assert data["data"]["medication_name"] == "Paracetamol"
    assert data["data"]["medication_dosage"] == "500 mg"
    assert "timestamp" in data["data"]
    assert "id" in data["data"]


def test_get_symptom_updates(client, test_patient):
    # 1. Create a symptom
    create_payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Back spasm during morning stretch",
        "severity": 7,
    }
    create_res = client.post("/api/symptoms", json=create_payload)
    assert create_res.status_code == status.HTTP_201_CREATED
    symptom_id = create_res.json()["data"]["id"]

    # 2. Add update 1: worsening
    upd1 = {
        "health_state": "worsening",
        "severity": 9,
        "notes": "Difficulty bending over or sitting upright."
    }
    res1 = client.post(f"/api/symptoms/{symptom_id}/updates", json=upd1)
    assert res1.status_code == status.HTTP_201_CREATED

    # 3. Add update 2: resolved / cured
    upd2 = {
        "health_state": "resolved",
        "severity": 1,
        "notes": "After hot compression and muscle relaxant, pain is completely gone."
    }
    res2 = client.post(f"/api/symptoms/{symptom_id}/updates", json=upd2)
    assert res2.status_code == status.HTTP_201_CREATED

    # 4. GET /api/symptoms/{symptom_id}/updates
    get_res = client.get(f"/api/symptoms/{symptom_id}/updates")
    assert get_res.status_code == status.HTTP_200_OK
    updates = get_res.json()
    assert len(updates) == 2
    assert updates[0]["health_state"] == "worsening"
    assert updates[1]["health_state"] == "resolved"

    # 5. Verify SymptomResponse includes updates
    sym_res = client.get(f"/api/symptoms?patient_id={test_patient.id}")
    assert sym_res.status_code == status.HTTP_200_OK
    matched = [s for s in sym_res.json() if s["id"] == symptom_id]
    assert len(matched) == 1
    assert len(matched[0]["updates"]) == 2


def test_add_symptom_update_validation_errors(client, test_patient):
    create_payload = {
        "patient_id": str(test_patient.id),
        "symptom_description": "Cold chills",
        "severity": 4,
    }
    create_res = client.post("/api/symptoms", json=create_payload)
    symptom_id = create_res.json()["data"]["id"]

    # Severity out of range (15)
    bad_sev = {
        "health_state": "improving",
        "severity": 15,
        "notes": "Invalid severity"
    }
    res = client.post(f"/api/symptoms/{symptom_id}/updates", json=bad_sev)
    assert res.status_code == UNPROCESSABLE_STATUS

    # Non-existent symptom ID
    random_id = str(uuid.uuid4())
    res_404 = client.post(f"/api/symptoms/{random_id}/updates", json={"health_state": "improving", "severity": 2})
    assert res_404.status_code == status.HTTP_404_NOT_FOUND



