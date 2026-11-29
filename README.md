<div align="center">

  <img src="logo.png" width="130" alt="Symora Logo" style="border-radius: 20px; box-shadow: 0 8px 24px rgba(0,0,0,0.12);" />

  # SYMORA HEALTH
  ### **Longitudinal Symptom Intelligence • Local Speech AI • Zero-Trust Clinical Telemetry**

  <p align="center">
    <em>"Bridging the communication barrier in digital healthcare with edge-native speech intelligence, longitudinal analytics, and offline medication synchronization."</em>
  </p>

  <!-- Badges -->
  <p align="center">
    <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.4-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://pytorch.org/"><img src="https://img.shields.io/badge/PyTorch-2.0+-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white" alt="PyTorch" /></a>
    <a href="https://supabase.com/"><img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" /></a>
    <a href="https://onnxruntime.ai/"><img src="https://img.shields.io/badge/ONNX_Runtime-int8_Quantized-005CED?style=for-the-badge&logo=onnx&logoColor=white" alt="ONNX Runtime" /></a>
    <a href="https://docs.pytest.org/"><img src="https://img.shields.io/badge/Pytest-77%2F77_Passing-success?style=for-the-badge&logo=pytest&logoColor=white" alt="Pytest" /></a>
    <a href="https://owasp.org/www-project-api-security/"><img src="https://img.shields.io/badge/Security-OWASP_Hardened-blueviolet?style=for-the-badge&logo=shield&logoColor=white" alt="OWASP" /></a>
  </p>

  <p align="center">
    <a href="#-system-architecture">Architecture</a> •
    <a href="#-key-capabilities">Capabilities</a> •
    <a href="#-medication-reminders--qr-synchronization">Medication QR Sync</a> •
    <a href="#-security--zero-trust-architecture">Security Matrix</a> •
    <a href="#-machine-learning-pipeline">Speech AI Pipeline</a> •
    <a href="#-api-specification">API Reference</a> •
    <a href="#-quickstart--local-development">Quickstart</a> •
    <a href="#-supabase-production-deployment">Supabase & Cloud</a> •
    <a href="#-automated-verification--test-suite">Verification</a>
  </p>
</div>

---

> [!IMPORTANT]
> **Clinical Boundary Disclaimer:**
> Symora is an advanced clinical telemetry and longitudinal symptom recording platform. It helps patients and clinicians log, transcribe, organize, and monitor physical symptoms and medication schedules over time. **Symora does not diagnose medical conditions, prescribe pharmacology, or provide medical triage advice.** All metrics, reminders, and trend charts describe historical telemetry to assist licensed healthcare providers during clinical review.

---

## 🌟 Executive Summary

In traditional healthcare tracking, patient symptom recall is notoriously subjective and prone to recency bias. Language barriers, physical discomfort, and disjointed medication schedules further degrade accurate clinical logging.

**Symora** solves this problem by delivering a zero-latency, privacy-first symptom ledger combining:
1. **Edge-Native Speech Recognition:** Built with **SraVaani-0.5-live FastConformer ASR**, executing **100% locally on device** with zero audio data transmitted to external third-party speech APIs.
2. **Real-Time Indic-to-English Neural Translation:** Powered by **IndicTrans2 ONNX int8**, translating multi-dialect regional Indic speech (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, etc.) directly into standardized clinical English.
3. **Longitudinal Trajectory Analytics:** Severity telemetry across a validated 1–10 clinical scale with mathematical preservation of true unrecorded days (missing telemetry is never corrupted into arbitrary zero values).
4. **Episode Progression & Medication Tracking:** Granular logging of health states (`improving`, `worsening`, `resolved`, `stable`, `cured`) for individual symptom episodes, with detailed pharmacological dosage, frequency, and duration tracking.
5. **Universal Medication Reminders & Offline QR Synchronization:** Dynamic QR code engine generating RFC 5545 standard `VEVENT` + `VALARM` payloads that open natively in iOS Reminders/Calendar and Android Calendar without requiring internet connectivity or web browsers, plus built-in camera QR scanning.
6. **Zero-Trust Hardened Architecture:** BOLA/IDOR tenant isolation, sliding window rate limiting, SHA-256 cryptographic model verification, audio magic byte container inspection, direct-to-disk streaming uploads, and Supabase Row Level Security (RLS) across all tables.

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend Architecture (React 18 + TypeScript + Vite)"]
        UI["Liquid Glass Interface<br/>(Tailwind CSS + Framer Motion)"]
        AudioRec["Audio Stream Capture<br/>(16kHz 16-bit Mono Web Audio)"]
        AuthMgt["Auth Manager<br/>(Dynamic Bearer Token + Role Guard)"]
        Charts["Interactive Telemetry<br/>(Recharts Trajectories)"]
        Progression["Health State Progression<br/>(Symptom Update Logs & Modal)"]
        RemindersUI["Medication Reminders<br/>(RFC 5545 QR Code & jsQR Scanner)"]
    end

    subgraph Edge["Security & Gateway Layer (FastAPI)"]
        SecHeaders["Security Headers Middleware<br/>(HSTS, CSP, X-Frame, Nosniff)"]
        RateLimiter["Sliding Window Rate Limiter<br/>(Thread-Safe Route Throttling)"]
        JWTAuth["JWT & Role Authorizer<br/>(Tenant Isolation & BOLA Defense)"]
    end

    subgraph ML["Local Neural Speech Engine"]
        StreamDisk["64KB Disk Streaming<br/>(Anti-OOM Buffer Pool)"]
        MagicCheck["Magic Byte Validator<br/>(Audio Container & 90s Duration Gate)"]
        SraVaani["SraVaani-0.5 FastConformer<br/>(PyTorch ASR + SHA-256 Manifest Guard)"]
        IndicTrans["IndicTrans2 ONNX int8<br/>(Multilingual Indic → English Translation)"]
    end

    subgraph Services["Core Application Services"]
        SymptomSvc["Symptom & Update Service<br/>(Chronological Sorting & Cascade)"]
        ReminderSvc["Reminder & iCalendar Service<br/>(RFC 5545 VEVENT Engine)"]
        AnalyticsSvc["Trajectory Analytics Service<br/>(Zero-Preserving Trajectories)"]
    end

    subgraph Storage["Persistent Data Tier"]
        ORM["SQLAlchemy 2.0 ORM<br/>(Patients, Symptoms, Medications,<br/>SymptomUpdates, Reminders)"]
        Alembic["Alembic Migrations<br/>(Versioning & DDL Scripts)"]
        DB[("PostgreSQL / Supabase<br/>(Row Level Security Enabled)")]
    end

    UI --> AudioRec
    AudioRec -->|Stream Multipart Audio| Edge
    UI --> AuthMgt
    AuthMgt -->|Bearer JWT| Edge
    
    Edge --> SecHeaders
    SecHeaders --> RateLimiter
    RateLimiter --> JWTAuth

    JWTAuth -->|Audio Payload| StreamDisk
    StreamDisk --> MagicCheck
    MagicCheck --> SraVaani
    SraVaani --> IndicTrans
    IndicTrans -->|Standardized Text| UI

    JWTAuth -->|Symptom & Update Actions| SymptomSvc
    JWTAuth -->|Schedule & QR Generation| ReminderSvc
    JWTAuth -->|Analytics Requests| AnalyticsSvc

    SymptomSvc --> ORM
    ReminderSvc --> ORM
    AnalyticsSvc --> ORM
    ORM --> Alembic
    Alembic --> DB
    DB -->|Chronological Ledgers| Charts
    DB -->|Progress Logs| Progression
    DB -->|Scheduled Events| RemindersUI
```

---

## 🚀 Key Capabilities

### 1. Edge-Native Speech AI (SraVaani-0.5-live)
- **Local Neural Graph:** Evaluates FastConformer speech weights locally via PyTorch and Apple Silicon / CUDA / CPU inference.
- **Zero Audio Cloud Leakage:** Protected Health Information (PHI) audio never leaves the host machine.
- **Microphone State Machine:** UI enforces state flow: `idle` → `permission_required` → `recording` → `processing` → `ready` → `error`.
- **Live 16kHz Waveform:** Visual feedback during dictation with real-time audio canvas rendering.
- **Non-Destructive Transcript Insertion:** Speech transcripts populate into the editable text area without overwriting previously typed notes.

### 2. IndicTrans2 Multilingual Neural Pipeline
- High-performance quantized ONNX int8 inference for instant regional Indic language translation into English.
- Automatic script and dialect detection across:
  - 🇮🇳 **Telugu** (`tel_Telu`)
  - 🇮🇳 **Hindi** (`hin_Deva`)
  - 🇮🇳 **Tamil** (`tam_Taml`)
  - 🇮🇳 **Kannada** (`kan_Knda`)
  - 🇮🇳 **Malayalam** (`mal_Mlym`)
  - 🇮🇳 **Bengali** (`ben_Beng`)
  - 🇮🇳 **Gujarati** (`guj_Gujr`)
  - 🇮🇳 **Punjabi** (`pan_Guru`)
  - 🇮🇳 **Odia** (`ory_Orya`)
  - 🇮🇳 **Urdu** (`urd_Arab`)

### 3. Longitudinal Symptom Analytics Engine
- **30-Day Severity Trajectory:** Computes rolling daily averages over real observation timestamps.
- **Zero-Preservation Truth:** Days without patient records are omitted rather than recorded as severity `0`, preventing mathematical distortion of medical telemetry.
- **Severity Classification:**
  - 🟢 **Mild (1–3):** Minor discomfort, minimal disruption to daily routine.
  - 🟡 **Moderate (4–6):** Noticeable symptoms, partial impairment of daily activities.
  - 🟠 **Severe (7–8):** Significant distress, pronounced functional impairment.
  - 🔴 **Very Severe (9–10):** Incapacitating agony, requiring immediate clinical attention.

### 4. Health State Progression & Medication Tracking
- **Multi-Medication Association:** Patients can attach multiple medications directly to a symptom entry (`medications` table: medicine name, dosage, frequency, and duration).
- **Longitudinal Episode Updates:** Symptoms naturally evolve over a day. Rather than creating disjointed duplicate entries, patients can record updates for an ongoing symptom:
  - Health states: `Improving`, `Worsening`, `Resolved / Cured`, `Stable`.
  - Severity re-evaluation on a 1–10 scale.
  - Granular progress notes (with voice input support).
  - Intermediate medications consumed for the update.
- **Interactive Detail Modal & Cascade Deletion:** Deep inspection modal displaying complete episode timelines, medications, and progression milestones, backed by database-level cascade deletion.

### 5. Medication Reminders & QR Code Synchronization
- **Scheduled Regimen Management:** Register upcoming medication doses with dosage, scheduled time, recurrence frequency (`Once`, `Daily`, `Weekly`, `Monthly`), and clinical instructions.
- **Dual-Mode Calendar / Reminder QR Codes:**
  - **Offline Device Calendar / Reminders (RFC 5545):** Generates standard iCalendar `BEGIN:VCALENDAR ... BEGIN:VEVENT` QR codes containing embedded `VALARM` triggers. When scanned by a native camera on iOS or Android, the device automatically prompts to add the scheduled alarm directly to the user's native Calendar or Reminders app — with zero browser redirection and zero reliance on local network connectivity.
  - **Universal Cloud Calendar:** Instant web URL shortcut for Google Calendar.
  - **Direct `.ics` Export:** Immediate file export supported both client-side and via backend endpoint (`GET /api/reminders/{id}/calendar.ics`).
- **In-App Camera & File QR Scanner:** Integrated video camera scanner and image upload scanner powered by `jsQR`, enabling instant verification and cross-device sync.

### 6. Zero-Trust Access & Patient Isolation
- Strict separation between **Patient** and **Clinician/Admin** roles.
- Patients can only retrieve, record, and delete their own health logs and medication reminders.
- BOLA (Broken Object Level Authorization) / IDOR defense prevents enumeration of other patients' medical records across all endpoints.

---

## 🛡️ Security & Zero-Trust Architecture

Symora features a comprehensive defense-in-depth model hardened against the OWASP Top 10 API Security Risks:

| Threat ID | Vulnerability Vector | Severity | Remediation Strategy | Verification Method |
| :--- | :--- | :---: | :--- | :--- |
| **SYM-VULN-01** | Unauthenticated Privilege Token Minting | **CRITICAL** | Gated `POST /api/auth/token`; elevated roles (`clinician`, `admin`) strictly require `admin_key` matching `settings.JWT_SECRET`. | `test_unauthenticated_clinician_token_minting_forbidden` |
| **SYM-VULN-02** | Master Dev Token Active in Production | **CRITICAL** | Dev shortcut tokens disabled outside `development`/`test` environments; neutralized to empty string in production settings. | `test_dev_tokens_rejected_in_production` |
| **SYM-VULN-03** | Default JWT Secret Fallback | **CRITICAL** | Pydantic validator aborts application startup if fallback key is used in production or staging. | `test_jwt_secret_validation_rejects_default_in_production` |
| **SYM-VULN-04** | Master Dev Credentials in Client Bundle | **CRITICAL** | Removed all hardcoded credentials from frontend assets; dynamic bearer token negotiation via `ensureAuthToken()`. | Production bundle regex scanning (0 hits) |
| **SYM-VULN-05** | Remote Code Execution (`trust_remote_code`) | **CRITICAL** | Model directory read-only enforcement (`0o555`) + SHA-256 cryptographic manifest verification on all Python code files. | `test_security.py` integrity audit |
| **SYM-VULN-06** | API Resource Exhaustion / Unbounded Calls | **CRITICAL** | Thread-safe sliding window rate limiter: transcribe (10/min), translate (30/min), auth (15/min), general API (200/min). | `test_rate_limiter_throttles_excessive_transcribe_requests` |
| **SYM-VULN-07** | Audio Duration Bypass via WebM | **MAJOR** | Magic byte validation (WAV, WebM, MP3, OGG, FLAC, AAC, M4A) + 90-second duration gate + 4MB WebM safe size ceiling. | `test_security.py` duration bounds |
| **SYM-VULN-08** | In-Memory Audio Multi-Buffer OOM Spike | **MAJOR** | Streamed request body in 64KB increments directly to temporary files on disk; zero in-memory heap duplication. | Unit & regression streaming upload tests |
| **SYM-VULN-09** | Unrestricted Patient Profile Creation | **MAJOR** | Restricted `POST /api/patients` to `clinician`, `admin`, and internal `service_role` tokens. | `test_patient_user_cannot_create_patient_profile` |
| **SYM-VULN-10** | Unprotected Supabase PostgREST Endpoints | **MAJOR** | Enabled PostgreSQL Row Level Security (RLS) on all 5 tables (`patients`, `symptoms`, `medications`, `symptom_updates`, `reminders`). | Alembic migration + Supabase RLS test scripts |
| **SYM-VULN-11** | Arbitrary Patient UUID Switcher in Frontend | **MAJOR** | Gated custom patient UUID input in `PatientSelector` exclusively to authenticated clinician and admin sessions. | Component conditional auth test |
| **SYM-VULN-12** | Unvalidated `src_lang` in Translation | **MINOR** | Regex validation (`^(auto\|[a-z]{3}_[A-Z][a-z]{3})$`) rejecting arbitrary inputs with HTTP 422. | `test_invalid_src_lang_rejected_on_translate` |
| **SYM-VULN-13** | Missing Standard HTTP Security Headers | **MINOR** | Injected `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, and sanitized errors. | `test_security_headers_present` |
| **SYM-VULN-14** | Unbounded Frontend Description Textarea | **MINOR** | Enforced `maxLength={2000}` attribute, live character counter display, and submit validation on `SymptomFormPage`. | Frontend form validation test |
| **SYM-VULN-15** | Vulnerable Build Tooling (`esbuild`) | **MINOR** | Upgraded Vite to `^6.4.6` (resolving GHSA-67mh-4wv8-2f99). `npm audit` reports 0 vulnerabilities. | Clean `npm audit` output |
| **SYM-VULN-16** | Cross-Tenant Reminder & Update Tampering (BOLA) | **MAJOR** | Strict token ownership checks on `POST /api/reminders`, `DELETE /api/reminders/{id}`, and `POST /api/symptoms/{id}/updates`. | `test_tenant_isolation_patient_cannot_access_others_reminders` |
| **SYM-VULN-17** | Orphaned Data on Symptom Deletion | **MINOR** | Database `ON DELETE CASCADE` foreign key constraints across `medications` and `symptom_updates` tables. | `test_delete_symptom_success` |

---

## 💻 Tech Stack & Infrastructure

```text
Symora Core Stack
├── Frontend
│   ├── Framework: React 18.3 (TypeScript 5.4)
│   ├── Build Tool: Vite 6.4.6 (Rollup + PostCSS)
│   ├── Styling: Tailwind CSS 3.4 + Glassmorphism UI
│   ├── Motion & Animation: Framer Motion 14 + GSAP 3
│   ├── Visualization: Recharts 2.12
│   ├── Barcode & QR: qrcode 1.5 + jsQR 1.4 (Real-time camera & canvas)
│   └── Icons: Lucide React 0.363
├── Backend
│   ├── Runtime: Python 3.15 / 3.11+
│   ├── Web Framework: FastAPI 0.115 (Asynchronous ASGI)
│   ├── Data Validation: Pydantic v2 (Strict Schema Enforcement)
│   ├── ORM & Migrations: SQLAlchemy 2.0 & Alembic
│   ├── Database: Supabase PostgreSQL (Managed Cloud) / SQLite (Local)
│   ├── Rate Limiter: In-Memory Sliding Window (Thread-Safe)
│   └── Calendar Protocols: RFC 5545 iCalendar (VEVENT + VALARM)
└── Machine Learning
    ├── Speech Recognition: SraVaani-0.5-live FastConformer ASR (PyTorch)
    ├── Audio Containers: PySoundFile & Librosa
    └── Neural Translation: IndicTrans2 ONNX int8 (Hari31416 Distilled)
```

---

## 📡 API Specification

Interactive OpenAPI documentation is live at `/docs` (Swagger UI) and `/redoc` (ReDoc) when running the server.

### Authentication Endpoints
| Method | Endpoint | Role Required | Rate Limit | Description |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/api/auth/token` | Public / Admin Key | 15 / min | Issue signed JWT token (`patient` role or `clinician`/`admin` role with admin key). |
| `GET` | `/api/auth/me` | Authenticated | 200 / min | Retrieve profile, role, and permission scope for the current token. |

### Patient Management
| Method | Endpoint | Role Required | Rate Limit | Description |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/api/patients` | Authenticated | 200 / min | List patients. Patients receive only their profile; clinicians view all patients. |
| `POST` | `/api/patients` | Clinician / Admin | 200 / min | Create a new registered patient profile. |
| `GET` | `/api/patients/{id}` | Patient / Clinician | 200 / min | Fetch patient metadata with strict tenant verification. |
| `GET` | `/api/patients/{id}/symptoms`| Patient / Clinician | 200 / min | Retrieve all chronological symptoms for patient (supports `limit`, `offset`). |
| `GET` | `/api/patients/{id}/recent` | Patient / Clinician | 200 / min | Retrieve the 5 most recent symptom entries for patient. |

### Symptom Recording & Progression
| Method | Endpoint | Role Required | Rate Limit | Description |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/api/symptoms` | Patient / Clinician | 200 / min | Query symptoms for an explicit `?patient_id=...` parameter (prevents enumeration). |
| `POST` | `/api/symptoms` | Patient / Clinician | 200 / min | Record a new symptom entry with description, severity (1–10), and optional medications list. |
| `DELETE` | `/api/symptoms/{id}` | Patient / Clinician | 200 / min | Delete a symptom episode, cascade-deleting associated medications and update logs. |
| `POST` | `/api/symptoms/{id}/updates` | Patient / Clinician | 200 / min | Add a chronological health update (`improving`, `worsening`, `resolved`, `stable`, `cured`). |
| `GET` | `/api/symptoms/{id}/updates` | Patient / Clinician | 200 / min | Retrieve all health updates logged for a specific symptom episode. |
| `GET` | `/api/symptoms/trends` | Patient / Clinician | 200 / min | Retrieve longitudinal trajectory analytics and daily averages for patient. |

### Medication Reminders & Calendar Sync
| Method | Endpoint | Role Required | Rate Limit | Description |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/api/reminders` | Patient / Clinician | 200 / min | List all medication reminders for active patient (`?patient_id=...`). |
| `POST` | `/api/reminders` | Patient / Clinician | 200 / min | Create a scheduled medication reminder with dosage, date/time, and recurrence frequency. |
| `POST` | `/api/reminders/{id}/toggle` | Patient / Clinician | 200 / min | Toggle a reminder active or inactive. |
| `DELETE` | `/api/reminders/{id}` | Patient / Clinician | 200 / min | Permanently delete a medication reminder. |
| `GET` | `/api/reminders/{id}/calendar.ics` | Patient / Clinician | 200 / min | Download standard RFC 5545 `.ics` calendar event with audio alarm trigger. |

### Neural Voice & Speech Translation
| Method | Endpoint | Role Required | Rate Limit | Description |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/api/voice/transcribe` | Authenticated | 10 / min | Ingest 16kHz audio stream, verify magic bytes, transcribe via SraVaani, and translate. |
| `POST` | `/api/voice/translate` | Authenticated | 30 / min | Translate Indic text into clinical English via IndicTrans2 ONNX int8 engine. |

---

## ⚡ Quickstart & Local Development

### Prerequisites
- **Python 3.11+** (Tested on Python 3.15)
- **Node.js 18+** & **npm 9+**
- (Optional) Local or remote **PostgreSQL / Supabase** instance

---

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database schema migrations
alembic upgrade head

# Initialize default patient seed record
python3 -m app.database_init

# Launch FastAPI development server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

*FastAPI will start on `http://localhost:8000`.*
- Health Check: `http://localhost:8000/health`
- Swagger UI Docs: `http://localhost:8000/docs`

---

### 2. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

*Vite dev server will start on `http://localhost:5173`.*

---

## ☁️ Supabase Production Deployment

Symora is fully integrated with **Supabase PostgreSQL** and includes production-ready Alembic DDL migrations and Row Level Security policies across all tables.

### Step 1: Configure `.env`
In `backend/.env`, configure your Supabase Transaction Pooler connection string:

```env
ENVIRONMENT=production
PROJECT_NAME="Symora Health"
PORT=8000
HOST=0.0.0.0

# Supabase Transaction Pooler (Port 6543)
DATABASE_URL=postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require

# Secure JWT Cryptographic Key (Must be changed in production)
JWT_SECRET=generate-a-strong-random-64-character-secret-key-here-2026
```

### Step 2: Apply Migrations & Enable RLS
Run the migration script to configure all tables and enable PostgreSQL Row Level Security:

```bash
cd backend
alembic upgrade head
```

### Step 3: Verify Supabase Policies
In the Supabase SQL Editor, verify that RLS is active across all 5 tables:

```sql
-- Verify RLS is enabled across all tables
SELECT tablename, rowsecurity FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('patients', 'symptoms', 'medications', 'symptom_updates', 'reminders');

-- Verify anon access is revoked
REVOKE ALL ON TABLE public.patients FROM anon;
REVOKE ALL ON TABLE public.symptoms FROM anon;
REVOKE ALL ON TABLE public.medications FROM anon;
REVOKE ALL ON TABLE public.symptom_updates FROM anon;
REVOKE ALL ON TABLE public.reminders FROM anon;
```

Full details and policy queries are documented in [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).

---

## 🧪 Automated Verification & Test Suite

The entire backend and frontend have been audited with zero synthetic or mock data compromises:

```bash
# Run full backend test suite (77 tests)
pytest backend/tests -v

# Run frontend type checking & production compilation
cd frontend && npm run build

# Run security audit on dependencies
npm audit
```

### Test Suite Execution Output
```text
============================= test session starts ==============================
platform darwin -- Python 3.15.2, pytest-9.2.0, pluggy-1.7.0
rootdir: /Users/chipichipi/Downloads/Symora/backend
configfile: pytest.ini
collected 77 items

backend/tests/test_analytics.py ....                                     [  5%]
backend/tests/test_e2e_live.py .....                                     [ 11%]
backend/tests/test_patients.py ......                                    [ 19%]
backend/tests/test_reminders.py ........                                 [ 29%]
backend/tests/test_security.py .....................                     [ 57%]
backend/tests/test_symptoms.py .........................                 [ 89%]
backend/tests/test_voice.py ........                                     [100%]

======================= 77 passed, 4 warnings in 12.46s ========================
```

---

## 📂 Project Structure

```text
Symora/
├── backend/
│   ├── alembic/                 # Database schema migrations
│   │   └── versions/            # Migration revisions (RLS & constraints)
│   ├── app/
│   │   ├── models/              # SQLAlchemy 2.0 ORM models
│   │   │   ├── patient.py       # Patient identity & clinical metadata
│   │   │   ├── symptom.py       # Symptom episodes & severity scores
│   │   │   ├── medication.py    # Pharmacological regimens per symptom
│   │   │   ├── symptom_update.py# Progression notes & health states
│   │   │   └── reminder.py      # Scheduled medication reminders
│   │   ├── repositories/        # Parameterized data access layers
│   │   ├── routers/             # REST endpoints (auth, patients, symptoms, reminders, voice, analytics)
│   │   ├── schemas/             # Pydantic v2 strict data schemas
│   │   ├── services/            # Business logic (SraVaani ASR, IndicTrans2, Analytics, Reminders)
│   │   ├── auth.py              # JWT token lifecycle & tenant isolation checks
│   │   ├── config.py            # Strict settings validation (Pydantic Settings)
│   │   ├── database.py          # SQLAlchemy engine & session pool
│   │   ├── rate_limiter.py      # In-memory sliding window rate limiter
│   │   └── main.py              # FastAPI application & security middleware
│   ├── tests/                   # 77 Pytest integration & security suites
│   │   ├── test_analytics.py    # Trajectory analytics & zero preservation
│   │   ├── test_e2e_live.py     # End-to-end integration workflows
│   │   ├── test_patients.py     # Patient lifecycle & authorization
│   │   ├── test_reminders.py    # Reminders CRUD, RFC 5545 ICS, tenant isolation
│   │   ├── test_security.py     # OWASP defense, rate limiting, BOLA checks
│   │   ├── test_symptoms.py     # Symptoms, medications, updates, cascade deletion
│   │   └── test_voice.py        # Speech pipeline & translation tests
│   ├── requirements.txt         # Pinned backend dependencies
│   └── pytest.ini               # Test configuration
├── frontend/
│   ├── public/                  # Static assets & brand logos
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── PatientSelector.tsx  # Dynamic tenant switching & auth sync
│   │   │   ├── VoiceInput.tsx       # Live speech waveform & dictation
│   │   │   ├── QRScannerModal.tsx   # Real-time camera & file QR scanner (jsQR)
│   │   │   └── SymptomDetailModal.tsx # Episode timeline & medication breakdown
│   │   ├── pages/               # Primary views
│   │   │   ├── LandingPage.tsx      # Platform overview & introduction
│   │   │   ├── DashboardPage.tsx    # Live telemetry & 30-day trajectories
│   │   │   ├── SymptomFormPage.tsx  # Episode creation & health state updates
│   │   │   ├── HistoryPage.tsx      # Chronological audit log & filterable list
│   │   │   └── RemindersPage.tsx    # Medication scheduler & offline QR codes
│   │   ├── services/            # API client & dynamic bearer token management
│   │   ├── types/               # TypeScript interfaces & clinical contracts
│   │   ├── App.tsx              # Root application router & state machine
│   │   └── main.tsx             # React DOM root
│   ├── package.json             # Pinned frontend dependencies
│   └── vite.config.ts           # Vite build & chunking configuration
├── docs/
│   └── SUPABASE_SETUP.md        # Supabase deployment & RLS configuration guide
├── logo.png                     # Official Symora Brand Icon
└── README.md                    # Primary documentation
```

---

## ⚖️ License & Medical Ethics

Distributed under the **MIT License**. See `LICENSE` for details.

**Medical Device Disclaimer:**
Symora is developed as software telemetry for personal health logging. It has not received FDA 510(k) clearance or CE Class IIa medical device certification. It is not intended for use in emergency medical situations or critical care triage.

<div align="center">
  <sub>Built with ❤️ for patient-centric digital healthcare.</sub>
</div>
