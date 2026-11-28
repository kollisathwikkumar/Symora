import io
import time
import uuid
import wave
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.config import settings

client = TestClient(app)


def test_e2e_health():
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "online"
    assert data["database"] == "healthy"


def test_e2e_demo_patient_exists():
    demo_id = settings.DEMO_PATIENT_ID
    res = client.get(f"/api/patients/{demo_id}")
    assert res.status_code == 200
    patient = res.json()
    assert patient["id"] == demo_id
    assert patient["name"] == settings.DEMO_PATIENT_NAME


def test_e2e_chronological_symptoms_and_creation():
    demo_id = settings.DEMO_PATIENT_ID

    # 1. Get initial symptoms
    res = client.get(f"/api/patients/{demo_id}/symptoms")
    assert res.status_code == 200
    initial_symptoms = res.json()
    initial_count = len(initial_symptoms)
    assert initial_count >= 5, "Database must have 5 or more symptom records"

    # Verify ascending chronological order
    for i in range(len(initial_symptoms) - 1):
        assert initial_symptoms[i]["timestamp"] <= initial_symptoms[i + 1]["timestamp"]

    # 2. Record a new symptom
    new_desc = f"E2E verification symptom: mild headache - {uuid.uuid4().hex[:6]}"
    post_res = client.post(
        "/api/symptoms",
        json={
            "patient_id": demo_id,
            "symptom_description": new_desc,
            "severity": 4
        }
    )
    assert post_res.status_code == 201
    created_data = post_res.json()["data"]
    assert created_data["symptom_description"] == new_desc
    assert created_data["severity"] == 4

    # 3. Retrieve updated history and verify new record is at the end (ascending)
    res_updated = client.get(f"/api/patients/{demo_id}/symptoms")
    assert res_updated.status_code == 200
    updated_symptoms = res_updated.json()
    assert len(updated_symptoms) == initial_count + 1

    latest_record = updated_symptoms[-1]
    assert latest_record["id"] == created_data["id"]
    assert latest_record["symptom_description"] == new_desc


def test_e2e_analytics():
    demo_id = settings.DEMO_PATIENT_ID
    res = client.get(f"/api/patients/{demo_id}/analytics?days=30")
    assert res.status_code == 200
    data = res.json()
    assert data["total_entries"] >= 5
    assert data["average_severity"] is not None
    assert 1 <= data["average_severity"] <= 10
    assert len(data["daily_averages"]) > 0

    # Ensure days without entries are NOT represented as zero
    for day in data["daily_averages"]:
        assert day["average_severity"] > 0
        assert day["entry_count"] > 0


def test_e2e_voice_transcribe():
    # Create valid 16kHz WAV
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16000)
        w.writeframes(b"\x00\x00" * 4800)  # 0.3 seconds
    buf.seek(0)

    res = client.post(
        "/api/voice/transcribe",
        files={"file": ("test_voice.wav", buf.read(), "audio/wav")}
    )
    assert res.status_code == 200
    data = res.json()
    assert "success" in data
    assert "transcript" in data
