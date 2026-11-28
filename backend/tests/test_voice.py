import io
import wave
from fastapi import status


def create_test_wav_bytes(duration_sec: float = 0.5, sample_rate: int = 16000) -> bytes:
    """Generate a valid silent 16kHz mono WAV file in bytes."""
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        num_frames = int(duration_sec * sample_rate)
        w.writeframes(b"\x00\x00" * num_frames)
    buf.seek(0)
    return buf.read()


def test_voice_transcribe_empty_file(client):
    response = client.post(
        "/api/voice/transcribe",
        files={"file": ("empty.wav", b"", "audio/wav")}
    )
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["success"] is False
    assert "empty" in data["message"].lower()


def test_voice_transcribe_valid_wav(client):
    wav_bytes = create_test_wav_bytes(0.3)
    response = client.post(
        "/api/voice/transcribe",
        files={"file": ("test_voice.wav", wav_bytes, "audio/wav")}
    )
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert "success" in data
    assert "transcript" in data


def test_voice_translate_telugu(client):
    payload = {
        "text": "నాకు చాలా హెడేక్ వచ్చస్తుంది నేను ఏం చెయ్యాలి చెప్పండి"
    }
    response = client.post("/api/voice/translate", json=payload)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["success"] is True
    assert data["detected_language"] == "tel_Telu"
    assert data["detected_language_name"] == "Telugu"
    assert "headache" in data["translated_text"].lower()


def test_voice_translate_english(client):
    payload = {
        "text": "Throbbing headache on left temple"
    }
    response = client.post("/api/voice/translate", json=payload)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["success"] is True
    assert data["detected_language"] == "eng_Latn"
    assert data["translated_text"] == "Throbbing headache on left temple"


def test_voice_translate_empty(client):
    payload = {"text": "   "}
    response = client.post("/api/voice/translate", json=payload)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["success"] is True
    assert data["translated_text"] == ""


def test_voice_transcribe_invalid_extension(client):
    response = client.post(
        "/api/voice/transcribe",
        files={"file": ("malicious.exe", b"fake binary data", "application/octet-stream")}
    )
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "unsupported audio format" in response.json()["detail"].lower()


def test_voice_transcribe_invalid_mime_type(client):
    response = client.post(
        "/api/voice/transcribe",
        files={"file": ("test.wav", b"content", "text/html")}
    )
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "content type" in response.json()["detail"].lower()


def test_voice_translate_excessive_length(client):
    payload = {"text": "A" * 5001}
    response = client.post("/api/voice/translate", json=payload)
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "maximum limit" in response.json()["detail"].lower()

