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
