# Symora — Digital Health Symptom Tracking Platform

<div align="center">
  <img src="logo.png" width="120" alt="Symora Logo" />
  <p><strong>Understand your health, one day at a time.</strong></p>
  <p>Local Voice-to-Text • Longitudinal Severity Analytics • Supabase Ready</p>
</div>

---

## 1. Overview

**Symora** is a digital health symptom-tracking and monitoring platform that helps patients record, organize, track, and understand their physical symptoms over time.

Instead of relying on fragmented notes or memory, patients have a centralized, privacy-first interface to document daily health experiences. Symora introduces **local voice-to-text** powered by the **SraVaani-0.5-live** FastConformer streaming speech model running 100% locally on the device—converting spoken symptoms directly into structured text for patient review and confirmation before submission.

> **Important Medical Boundary:**
> Symora is a symptom-recording and monitoring application. It does not diagnose diseases, prescribe medication, or replace professional medical advice. All insights and charts describe recorded patient telemetry rather than making clinical conclusions.

---

## 2. Key Capabilities & The Four Main Pages

Symora is structured into four primary workspaces:

1. **Landing Page (`/` or `#landing`):**
   - Brand identity, mission headline, product boundary notice.
   - Core capabilities breakdown: local speech AI, severity trend analysis, patient privacy, and chronological health ledger.
   - Quick navigation into the Dashboard and Symptom Form.

2. **Patient Dashboard (`#dashboard`):**
   - **Patient Overview:** Displays patient identity, total recorded entries, most recent entry timestamp, and average severity.
   - **Recent Symptoms:** Latest 5 clinical records with color-coded severity badges (1–10) and formatted timestamps.
   - **Severity Trend Visualization:** Interactive 30-day severity trajectory chart built with Recharts. Plots daily average severity from real database records (days without entries are not represented as zero).

3. **Symptom Form (`#form`):**
   - **Voice Input with SraVaani-0.5-live:** Microphone button supporting full state machine (`idle`, `permission_required`, `recording`, `processing`, `ready`, `error`). Live 16kHz audio waveform visualization.
   - **Transcript Review:** Spoken text is inserted directly into the multiline description field for patient review/editing. Existing typed text is preserved. Microphone does not automatically submit.
   - **Numeric Severity Rating:** Validated 1 to 10 integer selector with clinical severity guidance (Mild, Moderate, Severe, Very Severe).
   - **Server UTC Timestamp:** Precise UTC timestamps generated automatically on save.

4. **Symptom History (`#history`):**
   - Complete chronological timeline of all observations for the patient.
   - **Ascending Order:** Displays records chronologically from oldest at the top to latest at the bottom.
   - Search by description keywords and filter by severity level (All, Mild 1–3, Moderate 4–6, Severe 7–10).

---

## 3. System Architecture

```text
                                SYMORA APPLICATION
                                        |
                 +----------------------+----------------------+
                 |                                             |
            React + Vite Frontend                      Local Audio Capture
         (TypeScript + Tailwind CSS)                 (16kHz Mono Web Audio)
                 |                                             |
                 +----------------------+                      |
                                        |                      |
                                   REST API                    |
                                        |                      |
                                 Python FastAPI                |
                 +----------------------+                      |
                 |                      |                      |
            Patients API           Symptoms API                |
                 |                      |                      |
                 +----------------------+                      |
                                        |                      |
                                  SQLAlchemy 2.0               |
                                        |                      |
                                 PostgreSQL Driver             |
                                        |                      |
                         SUPABASE POSTGRESQL / SQLITE          |
                                        |                      |
                           +------------+------------+         |
                           |                         |         |
                      patients table           symptoms table  |
                                                               |
                                                               |
                                  LOCAL VOICE PROCESSING       |
                                             |                 |
                                    Browser Microphone         |
                                             |                 |
                                       16kHz PCM WAV <---------+
                                             |
                                  POST /api/voice/transcribe
                                             |
                                   SraVaani-0.5-live ASR
                               (/Users/chipichipi/speech-models)
                                             |
                                    Structured Transcript
                                             |
                                    Symptom Text Field
```

---

## 4. Tech Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Recharts.
- **Backend:** Python 3.15, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, Psycopg2.
- **Speech Model:** SraVaani-0.5-live FastConformer ASR (Local PyTorch / TorchScript graph).
- **Database:** Supabase PostgreSQL (with zero-config SQLite local development fallback).
- **Testing:** Pytest, FastAPI TestClient, HTTPX (25 automated tests).

---

## 5. Quickstart & Running Locally

### Backend Setup

```bash
cd backend

# Install dependencies (if not already installed)
pip install -r requirements.txt

# Run migrations and seed the demonstration patient
python3 -m app.database_init

# Start the FastAPI server (runs on http://localhost:8000)
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Interactive API documentation will be available at:
- Swagger UI: `http://localhost:8000/docs`
- Redoc: `http://localhost:8000/redoc`
- Health check: `http://localhost:8000/health`

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start Vite development server (runs on http://localhost:5173)
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 6. Supabase Integration Guide

The entire backend architecture has been built specifically for **Supabase PostgreSQL**. You can integrate your Supabase project in two simple steps without modifying any application code.

### Step 1: Add your Supabase Connection String in `backend/.env`

In `backend/.env`, replace the local `DATABASE_URL` with your Supabase PostgreSQL connection string:

```env
# Session mode / Transaction Pooler (Recommended for Supabase)
DATABASE_URL=postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[YOUR-REGION].pooler.supabase.com:6543/postgres?sslmode=require

# Or Direct Connection:
# DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres?sslmode=require
```

### Step 2: Apply Migrations & Seed Demo Patient

Run Alembic from the `backend/` directory:

```bash
cd backend
alembic upgrade head
python3 -m app.database_init
```

Alembic will automatically create the `patients` and `symptoms` tables in your Supabase database with all constraints, foreign keys, unique indexes, and seed demonstration data.

For full schema details, see [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).

---

## 7. Automated Test Suite

Symora includes a comprehensive test suite covering all specifications:

```bash
cd backend
pytest -v
```

**25/25 automated tests verify:**
- Valid symptom creation (HTTP 201)
- Validation rejects: empty strings, whitespace-only, severity < 1, severity > 10, decimal severity
- Patient existence checks (HTTP 404 for nonexistent patients)
- Unique timestamp constraint on `(patient_id, timestamp)`
- Ascending chronological ordering
- Strict data isolation across different patients
- 30-day severity calculations and daily averages without treating missing days as zero
- Voice transcription integration with SraVaani model
