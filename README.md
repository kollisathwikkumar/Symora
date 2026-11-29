<div align="center">

  <img src="logo.png" width="130" alt="Symora Logo" style="border-radius: 20px; box-shadow: 0 8px 24px rgba(0,0,0,0.12);" />

  # SYMORA HEALTH
  ### **Longitudinal Symptom Intelligence • Local Speech AI • Zero-Trust Clinical Telemetry**

  <p align="center">
    <em>"Bridging the communication barrier in digital healthcare with private self-hosted speech AI, longitudinal analytics, and offline medication synchronization."</em>
  </p>

  <!-- Badges -->
  <p align="center">
    <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.4-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://pytorch.org/"><img src="https://img.shields.io/badge/PyTorch-2.0+-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white" alt="PyTorch" /></a>
    <a href="https://supabase.com/"><img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" /></a>
    <a href="https://onnxruntime.ai/"><img src="https://img.shields.io/badge/ONNX_Runtime-int8_Quantized-005CED?style=for-the-badge&logo=onnx&logoColor=white" alt="ONNX Runtime" /></a>
    <a href="https://github.com/kollisathwikkumar/Symora/actions/workflows/ci.yml"><img src="https://github.com/kollisathwikkumar/Symora/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
    <a href="https://docs.pytest.org/"><img src="https://img.shields.io/badge/Pytest-95%2F95_Passing-success?style=for-the-badge&logo=pytest&logoColor=white" alt="Pytest" /></a>
    <a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Vitest-50%2F50_Passing-success?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" /></a>
    <a href="https://owasp.org/www-project-api-security/"><img src="https://img.shields.io/badge/Security-OWASP_Hardened-blueviolet?style=for-the-badge&logo=shield&logoColor=white" alt="OWASP" /></a>
  </p>

  <p align="center">
    <a href="#-system-architecture">Architecture</a> •
    <a href="#-key-capabilities">Capabilities</a> •
    <a href="#-end-to-end-code-walkthrough-patient-symptom-lifecycle">Code Walkthrough</a> •
    <a href="#-medication-reminders--qr-synchronization">Medication QR Sync</a> •
    <a href="#-security--zero-trust-architecture">Security Matrix</a> •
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
1. **Private Self-Hosted Speech AI (Zero Cloud Egress):** Built with **SraVaani-0.5-live FastConformer ASR**, executing on-premise on the FastAPI backend server (accelerated via CPU / Apple Silicon MPS / CUDA) with zero audio data transmitted to external third-party speech APIs, eliminating cloud eavesdropping risks and protecting PHI.
2. **Real-Time Indic-to-English Neural Translation:** Powered by **IndicTrans2 ONNX int8**, translating multi-dialect regional Indic speech (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, etc.) directly into standardized clinical English.
3. **Longitudinal Trajectory Analytics:** Severity telemetry across a validated 1–10 clinical scale with mathematical preservation of true unrecorded days (missing telemetry is never corrupted into arbitrary zero values).
4. **Episode Progression & Medication Tracking:** Granular logging of health states (`improving`, `worsening`, `resolved`, `stable`, `cured`) for individual symptom episodes, with detailed pharmacological dosage, frequency, and duration tracking.
5. **Universal Medication Reminders & Offline QR Synchronization:** Dynamic QR code engine generating RFC 5545 standard `VEVENT` + `VALARM` payloads that open natively in iOS Reminders/Calendar and Android Calendar without requiring internet connectivity or web browsers, plus built-in camera QR scanning.
6. **Zero-Trust Hardened Architecture:** Cryptographic patient identity verification upon token issuance (preventing unauthorized tenant claiming), strict BOLA/IDOR tenant isolation, sliding window rate limiting, SHA-256 cryptographic model verification, audio magic byte container inspection, direct-to-disk streaming uploads, and complete Row Level Security (RLS) migrations across all 5 database tables.

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend Architecture (React 18 + TypeScript + Vite)"]
        UI["Liquid Glass Interface<br/>(Tailwind CSS + Framer Motion)"]
        AudioRec["Audio Stream Capture<br/>(16kHz 16-bit Mono Web Audio MediaRecorder)"]
        AuthMgt["Auth Manager<br/>(Verified Bearer Token + Role Guard)"]
        Charts["Interactive Telemetry<br/>(Recharts Trajectories)"]
        Progression["Health State Progression<br/>(Symptom Update Logs & Modal)"]
        RemindersUI["Medication Reminders<br/>(RFC 5545 QR Code & jsQR Scanner)"]
    end

    subgraph Edge["Security & Gateway Layer (FastAPI Self-Hosted Backend)"]
        SecHeaders["Security Headers Middleware<br/>(HSTS, CSP, X-Frame, Nosniff)"]
        RateLimiter["Sliding Window Rate Limiter<br/>(Thread-Safe Route Throttling)"]
        JWTAuth["JWT Identity Verification & Auth<br/>(Tenant Isolation & BOLA Defense)"]
    end

    subgraph ML["Self-Hosted Local Neural Speech Engine"]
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
        Alembic["Alembic Migrations<br/>(RLS DDL & Schema Versioning)"]
        DB[("PostgreSQL / Supabase<br/>(Row Level Security Active on All 5 Tables)")]
    end

    UI --> AudioRec
    AudioRec -->|Stream Multipart Audio| Edge
    UI --> AuthMgt
    AuthMgt -->|Verified Bearer JWT| Edge
    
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

### 1. Private Self-Hosted Speech AI (SraVaani-0.5-live)
- **Local Host Neural Graph:** Evaluates FastConformer speech weights locally on the self-hosted FastAPI application server via PyTorch with Apple Silicon (MPS), CUDA, or CPU acceleration.
- **Zero Audio Cloud Egress:** Audio is captured in the browser client via the Web Audio / MediaRecorder API and streamed securely via multipart/form-data to the local FastAPI backend. **Protected Health Information (PHI) audio never leaves the self-hosted environment and is never routed to external cloud speech APIs.**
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
- **Verified Token Issuance:** Callers cannot arbitrarily mint tokens for other patients. Token issuance requires a verified patient access key (`patient_key`) or clinician administrative credentials (`admin_key`).
- BOLA (Broken Object Level Authorization) / IDOR defense prevents enumeration of other patients' medical records across all endpoints.

---

## 🧭 End-to-End Code Walkthrough: Patient Symptom Lifecycle

This walkthrough traces the execution of a primary user journey from user interaction in the browser to persistent database storage and analytics rendering:

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient / Clinician
    participant UI as Frontend (React / Vite)
    participant ASR as Voice Engine (FastAPI / SraVaani)
    participant Auth as Auth & Tenant Router (/api/auth)
    participant API as Symptom Router (/api/symptoms)
    participant DB as Supabase PostgreSQL (RLS Active)
    participant Analytics as Analytics Engine (/api/symptoms/trends)

    Note over Patient,UI: Step 1: Patient Selection & Identity Verification
    Patient->>UI: Selects Patient Profile or Registers New Patient
    UI->>Auth: POST /api/auth/token { role: "patient", patient_id, patient_key }
    Auth->>DB: Verify patient_key against access_key_hash (HMAC-SHA256)
    DB-->>Auth: Verified
    Auth-->>UI: Signed JWT (Bearer token bound to patient_id)

    Note over Patient,UI: Step 2: Voice Audio Capture & Edge Streaming
    Patient->>UI: Clicks MicrophoneButton & speaks symptom (e.g. Telugu)
    UI->>UI: audioRecorder.ts captures 16kHz mono audio via MediaRecorder
    UI->>ASR: POST /api/voice/transcribe (multipart audio + Bearer JWT)
    ASR->>ASR: Rate limiting -> Magic bytes validation -> FastConformer ASR
    ASR->>ASR: IndicTrans2 ONNX translates Telugu -> Standard Clinical English
    ASR-->>UI: { original_transcript, standardized_text, language: "tel_Telu" }

    Note over Patient,UI: Step 3: Clinical Review & Symptom Submission
    UI->>UI: Non-destructive text insertion into SymptomFormPage
    Patient->>UI: Sets severity slider (1-10), adds optional medications, clicks Submit
    UI->>API: POST /api/symptoms { patient_id, symptom_description, severity, medications }
    API->>API: verify_patient_access() enforces tenant isolation (BOLA check)
    API->>API: Pydantic SymptomCreate validates non-empty description (max 2000 chars) & severity 1..10
    API->>DB: SQLAlchemy ORM inserts into public.symptoms & public.medications
    Note over DB: PostgreSQL Row Level Security (RLS) verifies patient_id == auth.uid()
    DB-->>API: Persisted Symptom Entity (UUID, Timestamps, Cascade bindings)
    API-->>UI: HTTP 201 Created (SymptomResponse)

    Note over Patient,UI: Step 4: History Ledger & Trajectory Analytics
    UI->>API: GET /api/patients/{id}/symptoms
    API->>DB: SELECT * FROM symptoms WHERE patient_id = :id ORDER BY timestamp ASC
    DB-->>API: Symptom entries with attached medications and progression updates
    API-->>UI: SymptomHistoryTable renders chronological ledger & detail modal
    UI->>Analytics: GET /api/symptoms/trends?patient_id={id}&days=30
    Analytics->>DB: Fetch 30-day symptom severity telemetry
    Analytics->>Analytics: Computes daily rolling trajectory while preserving true unrecorded days
    Analytics-->>UI: Telemetry points with moving averages and acute spikes
    UI->>Patient: SymptomTrendChart displays interactive trajectory visualization
```

### Detailed Flow Tracing

1. **Identity Verification & Session Token Issuance (`backend/app/routers/auth.py`, `frontend/src/services/api.ts`):**
   - The user selects an active patient in [PatientSelector.tsx](file:///Users/chipichipi/Downloads/Symora/frontend/src/components/PatientSelector.tsx).
   - `apiService.switchPatient(patientId)` triggers a request to `POST /api/auth/token` with the patient's ID and cached `patient_key`.
   - The backend validates the credentials against `patients.access_key_hash` using constant-time `hmac.compare_digest`.
   - If valid, `create_access_token` mints a JWT containing claims `sub: <patient_id>`, `role: "patient"`, `patient_id: <patient_id>`, `iat`, and `exp`.
   - The client caches this token in `localStorage` and automatically attaches it as an `Authorization: Bearer <token>` header to all subsequent API calls.

2. **Audio Capture & Local Machine Learning Ingestion (`frontend/src/services/audioRecorder.ts`, `backend/app/routers/voice.py`):**
   - When the user clicks the microphone button, `audioRecorder.ts` queries `navigator.mediaDevices.getUserMedia` for 16kHz mono audio.
   - The audio stream is collected in chunks using the browser's `MediaRecorder` API. A real-time visual waveform provides visual feedback.
   - Upon completion, the audio blob is packaged into a `FormData` payload and sent to `POST /api/voice/transcribe`.
   - The FastAPI backend validates rate limits (10 requests/minute per IP), verifies audio container signatures (magic bytes for WAV/WebM/MP3/OGG), and ensures the duration is below 90 seconds to prevent denial-of-service memory exhaustion.
   - `TranscriptionService` loads the local PyTorch `SraVaani-0.5` FastConformer model (guarded by read-only filesystem permissions and SHA-256 manifest verification) to transcribe the regional audio speech.
   - `TranslationService` passes the transcript to `IndicTrans2` quantized ONNX int8, which translates regional Indic languages directly into standardized clinical English.

3. **Form Review & Symptom Submission (`frontend/src/pages/SymptomFormPage.tsx`, `backend/app/routers/symptoms.py`):**
   - The translated text seamlessly populates the description field in [SymptomFormPage.tsx](file:///Users/chipichipi/Downloads/Symora/frontend/src/pages/SymptomFormPage.tsx).
   - The patient adjusts the severity slider (1 to 10 scale) and adds optional medication details (name, dosage, frequency, duration).
   - On submission, the form issues `POST /api/symptoms` with the bound `patient_id`.
   - `verify_patient_access(patient_id, current_user)` ensures that patient users cannot inject records into any other patient's health ledger (BOLA/IDOR defense).
   - Pydantic strictly validates schema bounds: description length (1–2000 characters) and severity range (1–10).
   - SQLAlchemy's `SymptomRepository` writes the entry and associated child `Medication` rows to the database inside a transaction block.

4. **PostgreSQL Row Level Security Enforcement (`backend/alembic/versions/`):**
   - When deployed to PostgreSQL or Supabase, table-level Row Level Security (RLS) is active across all 5 tables (`patients`, `symptoms`, `medications`, `symptom_updates`, `reminders`).
   - Even if callers attempt to bypass the FastAPI gateway and connect directly to Supabase PostgREST endpoints, the database kernel strictly enforces:
     ```sql
     USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))
     ```
   - Anonymous access (`anon` role) is revoked across all tables, ensuring complete multi-tenant data isolation.

5. **History Ledger & Longitudinal Trajectory Rendering (`frontend/src/components/SymptomHistoryTable.tsx`, `frontend/src/components/SymptomTrendChart.tsx`):**
   - [SymptomHistoryTable.tsx](file:///Users/chipichipi/Downloads/Symora/frontend/src/components/SymptomHistoryTable.tsx) queries `GET /api/patients/{id}/symptoms` to display the chronological audit log with color-coded severity badges and medication pills.
   - Clicking on a symptom opens [SymptomDetailModal.tsx](file:///Users/chipichipi/Downloads/Symora/frontend/src/components/SymptomDetailModal.tsx), enabling patients to log subsequent health updates (`improving`, `worsening`, `resolved`, `stable`).
   - [SymptomTrendChart.tsx](file:///Users/chipichipi/Downloads/Symora/frontend/src/components/SymptomTrendChart.tsx) fetches rolling telemetry from `GET /api/symptoms/trends`. The `analytics_service.py` computes daily averages while strictly preserving true unrecorded days, rendering an authentic mathematical trajectory without artificial zero insertions.

---

## 🛡️ Security & Zero-Trust Architecture

Symora features a comprehensive defense-in-depth model hardened against the OWASP Top 10 API Security Risks:

| Threat ID | Vulnerability Vector | Severity | Remediation Strategy | Verification Method |
| :--- | :--- | :---: | :--- | :--- |
| **SYM-VULN-01** | Unauthenticated Privilege Escalation | **CRITICAL** | Gated `POST /api/auth/token`; elevated roles (`clinician`, `admin`) strictly require `admin_key` matching `settings.JWT_SECRET` or `DEV_AUTH_TOKEN`. | `test_unauthenticated_clinician_token_minting_forbidden` |
| **SYM-VULN-02** | Master Dev Token Active in Production | **CRITICAL** | Dev shortcut tokens disabled outside `development`/`test` environments; neutralized to empty string in production settings. | `test_dev_tokens_rejected_in_production` |
| **SYM-VULN-03** | Default JWT Secret Fallback | **CRITICAL** | Pydantic validator aborts application startup if fallback key is used in production or staging. | `test_jwt_secret_validation_rejects_default_in_production` |
| **SYM-VULN-04** | Master Dev Credentials in Client Bundle | **CRITICAL** | Removed all hardcoded credentials from frontend assets; dynamic bearer token negotiation via `ensureAuthToken()`. | Production bundle regex scanning (0 hits) |
| **SYM-VULN-05** | Remote Code Execution (`trust_remote_code`) | **CRITICAL** | Model directory read-only enforcement (`0o555`) + SHA-256 cryptographic manifest verification on all Python code files. | `test_security.py` integrity audit |
| **SYM-VULN-06** | API Resource Exhaustion / Unbounded Calls | **CRITICAL** | Thread-safe sliding window rate limiter: transcribe (10/min), translate (30/min), auth (15/min), general API (200/min). | `test_rate_limiter_throttles_excessive_transcribe_requests` |
| **SYM-VULN-07** | Audio Duration Bypass via WebM | **MAJOR** | Magic byte validation (WAV, WebM, MP3, OGG, FLAC, AAC, M4A) + 90-second duration gate + 4MB WebM safe size ceiling. | `test_security.py` duration bounds |
| **SYM-VULN-08** | In-Memory Audio Multi-Buffer OOM Spike | **MAJOR** | Streamed request body in 64KB increments directly to temporary files on disk; zero in-memory heap duplication. | Unit & regression streaming upload tests |
| **SYM-VULN-09** | Unrestricted Patient Profile Creation | **MAJOR** | Restricted `POST /api/patients` to `clinician`, `admin`, and internal `service_role` tokens. | `test_patient_user_cannot_create_patient_profile` |
| **SYM-VULN-10** | Unprotected Supabase PostgREST Endpoints | **MAJOR** | Enabled PostgreSQL Row Level Security (RLS) on all 5 tables (`patients`, `symptoms`, `medications`, `symptom_updates`, `reminders`) across all Alembic migrations (`b2c3d4e5f6a7`). | `test_all_five_tables_have_rls_in_migrations` |
| **SYM-VULN-11** | Arbitrary Patient UUID Switcher in Frontend | **MAJOR** | Gated custom patient UUID input in `PatientSelector` exclusively to authenticated clinician and admin sessions. | `PatientSelector.test.tsx` role enforcement test |
| **SYM-VULN-12** | Unvalidated `src_lang` in Translation | **MINOR** | Regex validation (`^(auto\|[a-z]{3}_[A-Z][a-z]{3})$`) rejecting arbitrary inputs with HTTP 422. | `test_invalid_src_lang_rejected_on_translate` |
| **SYM-VULN-13** | Missing Standard HTTP Security Headers | **MINOR** | Injected `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, and sanitized errors. | `test_security_headers_present_on_response` |
| **SYM-VULN-14** | Unbounded Frontend Description Textarea | **MINOR** | Enforced `maxLength={2000}` attribute, live character counter display, and submit validation on `SymptomFormPage`. | Frontend form validation tests |
| **SYM-VULN-15** | Vulnerable Build Tooling (`esbuild`) | **MINOR** | Upgraded Vite to `^6.4.6` (resolving GHSA-67mh-4wv8-2f99). `npm audit` reports 0 vulnerabilities. | Clean `npm audit` output |
| **SYM-VULN-16** | Cross-Tenant Reminder & Update Tampering (BOLA) | **MAJOR** | Strict token ownership checks on `POST /api/reminders`, `DELETE /api/reminders/{id}`, and `POST /api/symptoms/{id}/updates`. | `test_tenant_isolation_patient_cannot_access_others_reminders` |
| **SYM-VULN-17** | Orphaned Data on Symptom Deletion | **MINOR** | Database `ON DELETE CASCADE` foreign key constraints across `medications` and `symptom_updates` tables. | `test_delete_symptom_success` |
| **SYM-VULN-18** | Unverified Patient Token Issuance (BOLA/IDOR) | **CRITICAL** | Gated `/api/auth/token` patient token minting: requires verified `patient_key` or clinician delegation. Rejects arbitrary caller-specified patient IDs with 401 Unauthorized. | `test_unauthenticated_arbitrary_patient_token_minting_rejected` |

---

## 💻 Tech Stack & Infrastructure

```text
Symora Core Stack
├── Frontend
│   ├── Framework: React 18.3 (TypeScript 5.4)
│   ├── Build Tool: Vite 6.4.6 (Rollup + PostCSS)
│   ├── Test Suite: Vitest 5.1 + React Testing Library + JSDOM (50/50 Passing)
│   ├── Styling: Tailwind CSS 3.4 + Glassmorphism UI
│   ├── Motion & Animation: Framer Motion 14 + GSAP 3
│   ├── Visualization: Recharts 2.12
│   ├── Barcode & QR: qrcode 1.5 + jsQR 1.4 (Real-time camera & canvas)
│   └── Icons: Lucide React 0.363
├── Backend
│   ├── Runtime: Python 3.15 / 3.12+ (PEP 517/621 Standards)
│   ├── Web Framework: FastAPI 0.115 (Asynchronous ASGI)
│   ├── Test Suite: Pytest 9.2 + AnyIO (87/87 Passing)
│   ├── Data Validation: Pydantic v2 (Strict Schema Enforcement)
│   ├── ORM & Migrations: SQLAlchemy 2.0 & Alembic (7 Migrations, Full RLS)
│   ├── Database: Supabase PostgreSQL (Managed Cloud) / SQLite (Local)
│   ├── Rate Limiter: In-Memory Sliding Window (Thread-Safe)
│   └── Calendar Protocols: RFC 5545 iCalendar (VEVENT + VALARM)
└── Machine Learning (Self-Hosted Local Inference)
    ├── Speech Recognition: SraVaani-0.5-live FastConformer ASR (PyTorch)
    ├── Audio Containers: PySoundFile & Librosa (Magic Byte Verification)
    └── Neural Translation: IndicTrans2 ONNX int8 (Hari31416 Distilled)
```

---

## 📡 API Specification

Interactive OpenAPI documentation is live at `/docs` (Swagger UI) and `/redoc` (ReDoc) when running the server.

### Authentication Endpoints
| Method | Endpoint | Role Required | Rate Limit | Description |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/api/auth/token` | Verified Identity | 15 / min | Issue signed JWT token. Requires `patient_key` for patient role, or `admin_key` for clinician/admin roles. Rejects unverified identity claims. |
| `GET` | `/api/auth/me` | Authenticated | 200 / min | Retrieve profile, role, and permission scope for the current token. |

### Patient Management
| Method | Endpoint | Role Required | Rate Limit | Description |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/api/patients` | Authenticated | 200 / min | List patients. Patients receive only their profile; clinicians view all patients. |
| `POST` | `/api/patients` | Clinician / Admin | 200 / min | Create a new registered patient profile and generate a one-time access key. |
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
- **Python 3.11+** (Tested on Python 3.12 and 3.15)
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

# Install dependencies (includes PyJWT and Cryptography)
pip install -r requirements.txt

# Run database schema migrations (Establishes tables and full RLS)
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

Symora is fully integrated with **Supabase PostgreSQL** and includes production-ready Alembic DDL migrations and Row Level Security policies across all 5 tables.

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

The entire backend and frontend test suites are fully automated, reproducible, and passing 100%:

### Backend Test Suite (Pytest)
```bash
# Run full backend test suite (87 tests)
pytest backend/tests -v

# Or run using python3 explicitly:
python3 -m pytest backend/tests -v
```

```text
============================= test session starts ==============================
platform darwin -- Python 3.12.14, pytest-9.2.0, pluggy-1.7.0
rootdir: /Users/chipichipi/Downloads/Symora
configfile: pytest.ini
testpaths: backend/tests
plugins: anyio-4.16.0
collected 87 items

backend/tests/test_analytics.py ....                                     [  4%]
backend/tests/test_e2e_live.py .....                                     [ 10%]
backend/tests/test_jwt_defensive.py ....                                 [ 14%]
backend/tests/test_migrations_rls.py ..                                  [ 17%]
backend/tests/test_patients.py ......                                    [ 24%]
backend/tests/test_reminders.py ........                                 [ 33%]
backend/tests/test_security.py .........................                 [ 62%]
backend/tests/test_symptoms.py .........................                 [ 90%]
backend/tests/test_voice.py ........                                     [100%]

======================= 87 passed, 3 warnings in 13.29s ========================
```

### Frontend Test Suite (Vitest)
```bash
# Run full frontend test suite (50 tests)
cd frontend && npm test

# Run frontend production build & TypeScript validation
cd frontend && npm run build
```

```text
 RUN  v5.1.2 /Users/chipichipi/Downloads/Symora/frontend

 ✓ src/test/api.test.ts (13 tests) 14ms
 ✓ src/test/SeverityBadge.test.tsx (5 tests) 31ms
 ✓ src/test/MicrophoneButton.test.tsx (7 tests) 214ms
 ✓ src/test/SymptomHistoryTable.test.tsx (9 tests) 260ms
 ✓ src/test/SymptomDetailModal.test.tsx (6 tests) 316ms
 ✓ src/test/PatientSelector.test.tsx (10 tests) 371ms

 Test Files  6 passed (6)
      Tests  50 passed (50)
   Duration  1.78s
```

---

## 📂 Project Structure

```text
Symora/
├── backend/
│   ├── alembic/                 # Database schema migrations
│   │   └── versions/            # Migration revisions (7 revisions: RLS, tables, constraints)
│   ├── app/
│   │   ├── models/              # SQLAlchemy 2.0 ORM models
│   │   │   ├── patient.py       # Patient identity, hashed keys & clinical metadata
│   │   │   ├── symptom.py       # Symptom episodes & severity scores
│   │   │   ├── medication.py    # Pharmacological regimens per symptom
│   │   │   ├── symptom_update.py# Progression notes & health states
│   │   │   └── reminder.py      # Scheduled medication reminders
│   │   ├── repositories/        # Parameterized data access layers
│   │   ├── routers/             # REST endpoints (auth, patients, symptoms, reminders, voice, analytics)
│   │   ├── schemas/             # Pydantic v2 strict data schemas
│   │   ├── services/            # Business logic (SraVaani ASR, IndicTrans2, Analytics, Reminders)
│   │   ├── auth.py              # JWT token lifecycle, defensive import & tenant isolation checks
│   │   ├── config.py            # Strict settings validation (Pydantic Settings)
│   │   ├── database.py          # SQLAlchemy engine & session pool
│   │   ├── rate_limiter.py      # In-memory sliding window rate limiter
│   │   └── main.py              # FastAPI application & security middleware
│   ├── tests/                   # 87 Pytest integration & security suites
│   │   ├── test_analytics.py    # Trajectory analytics & zero preservation
│   │   ├── test_e2e_live.py     # End-to-end integration workflows
│   │   ├── test_jwt_defensive.py# Defensive JWT fallbacks & token behavior
│   │   ├── test_migrations_rls.py# Alembic migration cycle & full 5-table RLS verification
│   │   ├── test_patients.py     # Patient lifecycle & authorization
│   │   ├── test_reminders.py    # Reminders CRUD, RFC 5545 ICS, tenant isolation
│   │   ├── test_security.py     # OWASP defense, rate limiting, BOLA/IDOR checks, verified token minting
│   │   ├── test_symptoms.py     # Symptoms, medications, updates, cascade deletion
│   │   └── test_voice.py        # Speech pipeline & translation tests
│   ├── requirements.txt         # Pinned backend dependencies
│   ├── pyproject.toml           # Standard PEP 517/621 packaging & test config
│   └── pytest.ini               # Test discovery configuration
├── frontend/
│   ├── public/                  # Static assets & brand logos
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── PatientSelector.tsx  # Dynamic tenant switching, auth sync & access key management
│   │   │   ├── MicrophoneButton.tsx # Live speech recording state machine & audio visualizer
│   │   │   ├── SeverityBadge.tsx    # Standardized clinical severity scale indicators
│   │   │   ├── SymptomTrendChart.tsx# Recharts longitudinal trajectory analytics
│   │   │   ├── SymptomHistoryTable.tsx# Chronological symptom ledger with multi-filters
│   │   │   └── SymptomDetailModal.tsx # Episode timeline & health state progression
│   │   ├── pages/               # Primary application views
│   │   ├── services/            # API client & dynamic bearer token management
│   │   ├── test/                # 50 Vitest + React Testing Library suites
│   │   │   ├── api.test.ts          # API token lifecycle, retry logic & auth headers
│   │   │   ├── SeverityBadge.test.tsx# Visual clinical severity ratings
│   │   │   ├── PatientSelector.test.tsx# Role-based access & tenant isolation UI
│   │   │   ├── MicrophoneButton.test.tsx# Recording state machine & error handling
│   │   │   ├── SymptomHistoryTable.test.tsx# Table rendering & multi-criteria filters
│   │   │   └── SymptomDetailModal.test.tsx# Progressive health state updates
│   │   ├── types/               # TypeScript interfaces & clinical contracts
│   │   ├── App.tsx              # Root application router & state machine
│   │   └── main.tsx             # React DOM root
│   ├── package.json             # Pinned frontend dependencies with test scripts
│   ├── tsconfig.json            # TypeScript configuration
│   ├── vitest.config.ts         # Vitest test runner configuration
│   └── vite.config.ts           # Vite build & chunking configuration
├── docs/
│   └── SUPABASE_SETUP.md        # Supabase deployment & RLS configuration guide
├── logo.png                     # Official Symora Brand Icon
├── pyproject.toml               # Unified project pytest specification
├── pytest.ini                   # Root pytest discovery configuration
└── README.md                    # Primary documentation
```

---

## 🤖 AI Usage & Engineering Disclosure

In developing **Symora**, AI tools and assistive coding agents were integrated responsibly into the engineering workflow to accelerate development while maintaining strict clinical and architectural standards.

### 1. AI Tools Utilized
- **AI Coding Assistants & LLMs:** Leveraged for rapid boilerplate generation, initial component scaffolding, test fixture synthesis, and schema definition.
- **Self-Hosted Speech & Translation AI:** Integrated **SraVaani-0.5-live FastConformer ASR** and **IndicTrans2** for private, on-premise clinical speech transcription and multilingual translation with zero external cloud egress.

### 2. Areas of AI Contribution
- **Boilerplate & Schema Scaffolding:** Accelerating initial SQLAlchemy 2.0 ORM models, Pydantic v2 validation schemas, and TypeScript interfaces.
- **Test Suite Generation:** Bootstrapping baseline unit test assertions, edge-case permutations, and synthetic clinical observation fixtures.
- **UI & Visualization Setup:** Scaffolding Tailwind CSS component layouts and Recharts longitudinal trend chart configurations.

### 3. Human Verification & Architectural Validation
Every architectural decision and AI-assisted implementation was manually reviewed, verified, and gated:
- **Zero vs. Unrecorded Day Distinction:** Rigorously reviewed and designed in `analytics_service.py` to ensure unrecorded days are never conflated with a severity of `0`, maintaining true clinical observation integrity.
- **Zero-Trust Telemetry & Tenant Isolation:** Manually audited cryptographic key hashing, tenant isolation headers, BOLA/IDOR mitigations, and PostgreSQL Row-Level Security (RLS).
- **Audio Pipeline Privacy:** Confirmed that speech recognition and translation pipelines run strictly within the self-hosted environment without third-party data transmission.
- **Automated Verification:** Verified all 87 backend Pytest suites and 50 frontend Vitest suites to guarantee end-to-end correctness and regressions-free operation.

---

## ⚖️ License & Medical Ethics

Distributed under the **MIT License**. See `LICENSE` for details.

**Medical Device Disclaimer:**
Symora is developed as software telemetry for personal health logging. It has not received FDA 510(k) clearance or CE Class IIa medical device certification. It is not intended for use in emergency medical situations or critical care triage.

<div align="center">
  <sub>Built with ❤️ for patient-centric digital healthcare.</sub>
</div>
