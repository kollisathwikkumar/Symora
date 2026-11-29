# Supabase PostgreSQL Integration Guide for Symora

This document explains how to connect Symora directly to your Supabase PostgreSQL database.

---

## 1. Supabase Relational Schema Overview

Symora defines two relational tables with strict database-level constraints:

### A. `patients` Table

| Column | Data Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Unique patient identifier |
| `name` | `VARCHAR(255)` | `NOT NULL` | Patient full display name |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT now()` | Account creation time |

### B. `symptoms` Table

| Column | Data Type | Modifiers / Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Unique symptom record identifier |
| `patient_id` | `UUID` | `NOT NULL`, `FOREIGN KEY REFERENCES patients(id) ON DELETE CASCADE` | Associated patient |
| `symptom_description` | `TEXT` | `NOT NULL`, `CHECK (length(trim(symptom_description)) > 0)` | Description of symptom |
| `severity` | `INTEGER` | `NOT NULL`, `CHECK (severity >= 1 AND severity <= 10)` | Severity rating (1 to 10) |
| `timestamp` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT now()` | Observation time in UTC |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT now()` | Record creation time in UTC |

**Constraints & Indexes:**
- Unique constraint: `UNIQUE (patient_id, timestamp)`
- Composite index: `idx_symptoms_patient_timestamp ON symptoms (patient_id, timestamp)`
- Single index: `ix_symptoms_patient_id ON symptoms (patient_id)`
- Single index: `ix_symptoms_timestamp ON symptoms (timestamp)`

---

## 2. SQL DDL for Supabase SQL Editor (Optional Direct Creation)

If you prefer to run SQL directly in the Supabase SQL Editor rather than using Alembic:

```sql
-- 1. Create Patients Table
CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Create Symptoms Table
CREATE TABLE IF NOT EXISTS public.symptoms (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    symptom_description TEXT NOT NULL,
    severity INTEGER NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    original_transcript TEXT,
    detected_language VARCHAR(32) DEFAULT 'en',
    CONSTRAINT check_severity_range CHECK (severity >= 1 AND severity <= 10),
    CONSTRAINT check_description_non_empty CHECK (length(trim(symptom_description)) > 0),
    CONSTRAINT uq_patient_timestamp UNIQUE (patient_id, timestamp)
);

-- 3. Create Medications Table
CREATE TABLE IF NOT EXISTS public.medications (
    id UUID PRIMARY KEY,
    symptom_id UUID NOT NULL REFERENCES public.symptoms(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    frequency VARCHAR(100),
    duration VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Create Symptom Updates Table (Health State Progression)
CREATE TABLE IF NOT EXISTS public.symptom_updates (
    id UUID PRIMARY KEY,
    symptom_id UUID NOT NULL REFERENCES public.symptoms(id) ON DELETE CASCADE,
    health_state VARCHAR(50) NOT NULL DEFAULT 'stable',
    severity INTEGER NOT NULL,
    notes TEXT,
    medication_name VARCHAR(255),
    medication_dosage VARCHAR(100),
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT check_update_severity_range CHECK (severity >= 1 AND severity <= 10)
);

-- 5. Create Reminders Table (Medication Schedules & QR Sync)
CREATE TABLE IF NOT EXISTS public.reminders (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    reminder_time TIMESTAMPTZ NOT NULL,
    frequency VARCHAR(50) NOT NULL DEFAULT 'once',
    instructions TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Indexes for High-Performance Queries (Zero Duplicates)
CREATE INDEX IF NOT EXISTS ix_symptoms_patient_id ON public.symptoms (patient_id);
CREATE INDEX IF NOT EXISTS ix_symptoms_timestamp ON public.symptoms (timestamp);
CREATE INDEX IF NOT EXISTS ix_medications_symptom_id ON public.medications (symptom_id);
CREATE INDEX IF NOT EXISTS ix_symptom_updates_symptom_id ON public.symptom_updates (symptom_id);
CREATE INDEX IF NOT EXISTS ix_symptom_updates_timestamp ON public.symptom_updates (timestamp);
CREATE INDEX IF NOT EXISTS ix_reminders_patient_id ON public.reminders (patient_id);
CREATE INDEX IF NOT EXISTS ix_reminders_reminder_time ON public.reminders (reminder_time);
CREATE INDEX IF NOT EXISTS ix_reminders_is_active ON public.reminders (is_active);

-- 7. Enable Row Level Security (RLS) (SYM-VULN-10 Remediation)
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.symptoms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.symptom_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- 8. Revoke Public Anon Access (Eliminating Sensitive Columns Exposure)
REVOKE ALL ON TABLE public.patients FROM anon;
REVOKE ALL ON TABLE public.symptoms FROM anon;
REVOKE ALL ON TABLE public.medications FROM anon;
REVOKE ALL ON TABLE public.symptom_updates FROM anon;
REVOKE ALL ON TABLE public.reminders FROM anon;

-- 9. Implement Strict, Non-Overlapping Row Level Security Policies
-- Patients policies (one policy per command to prevent multiple permissive policies)
CREATE POLICY "patients_select_policy" ON public.patients
    FOR SELECT TO authenticated
    USING (id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "patients_insert_policy" ON public.patients
    FOR INSERT TO authenticated
    WITH CHECK ((SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "patients_update_policy" ON public.patients
    FOR UPDATE TO authenticated
    USING (id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))
    WITH CHECK (id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "patients_delete_policy" ON public.patients
    FOR DELETE TO authenticated
    USING ((SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

-- Symptoms policies
CREATE POLICY "symptoms_select_policy" ON public.symptoms
    FOR SELECT TO authenticated
    USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "symptoms_insert_policy" ON public.symptoms
    FOR INSERT TO authenticated
    WITH CHECK (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "symptoms_update_policy" ON public.symptoms
    FOR UPDATE TO authenticated
    USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))
    WITH CHECK (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "symptoms_delete_policy" ON public.symptoms
    FOR DELETE TO authenticated
    USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

-- Medications policies
CREATE POLICY "medications_select_policy" ON public.medications
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

CREATE POLICY "medications_insert_policy" ON public.medications
    FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

CREATE POLICY "medications_update_policy" ON public.medications
    FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))))
    WITH CHECK (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

CREATE POLICY "medications_delete_policy" ON public.medications
    FOR DELETE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

-- Symptom Updates policies
CREATE POLICY "symptom_updates_select_policy" ON public.symptom_updates
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

CREATE POLICY "symptom_updates_insert_policy" ON public.symptom_updates
    FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

CREATE POLICY "symptom_updates_update_policy" ON public.symptom_updates
    FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))))
    WITH CHECK (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

CREATE POLICY "symptom_updates_delete_policy" ON public.symptom_updates
    FOR DELETE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

-- Reminders policies
CREATE POLICY "reminders_select_policy" ON public.reminders
    FOR SELECT TO authenticated
    USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "reminders_insert_policy" ON public.reminders
    FOR INSERT TO authenticated
    WITH CHECK (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "reminders_update_policy" ON public.reminders
    FOR UPDATE TO authenticated
    USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))
    WITH CHECK (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

CREATE POLICY "reminders_delete_policy" ON public.reminders
    FOR DELETE TO authenticated
    USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

-- 7. Initialize Default Patient
INSERT INTO public.patients (id, name, created_at)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'Alex Johnson',
    timezone('utc'::text, now()) - INTERVAL '30 days'
)
ON CONFLICT (id) DO NOTHING;
```

---

## 3. Row Level Security (RLS) Architecture & Threat Mitigation (SYM-VULN-10)

### Threat Vector Overview
By default in Supabase, PostgREST auto-exposes all tables in the `public` schema over HTTP REST endpoints. If tables lack Row Level Security (RLS), anyone possessing the client-side `anon` key (embedded in web client bundles) can directly query `GET /rest/v1/patients` or `GET /rest/v1/symptoms` without passing through the backend API or JWT verification checks. In a healthcare system handling Protected Health Information (PHI), this constitutes a critical data leak vulnerability.

### Security Controls Implemented

1. **Mandatory Table RLS Activation:**
   ```sql
   ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.symptoms ENABLE ROW LEVEL SECURITY;
   ```
   Ensures that PostgreSQL default-deny semantics apply to all queries. Unless an explicit permissive policy matches, queries return zero rows or fail.

2. **Explicit Revocation of Anonymous (`anon`) Access:**
   ```sql
   REVOKE ALL ON TABLE public.patients FROM anon;
   REVOKE ALL ON TABLE public.symptoms FROM anon;
   ```
   PostgREST maps unauthenticated requests and requests bearing the public anon key to PostgreSQL's `anon` database role. Revoking all permissions prevents unauthenticated callers from reading, inserting, updating, or deleting patient health records through PostgREST.

3. **Patient & Clinician Isolation Policies:**
   - **`Patients isolated select`**:
     ```sql
     CREATE POLICY "Patients isolated select" ON public.patients
         FOR SELECT TO authenticated
         USING (id = auth.uid() OR auth.jwt()->>'role' IN ('clinician', 'admin', 'service_role'));
     ```
     Limits patient record queries so regular authenticated patients can only inspect their own profile (`id = auth.uid()`), while authorized clinicians, administrators, and backend service accounts retain necessary clinical visibility.
   - **`Clinicians full access`**:
     ```sql
     CREATE POLICY "Clinicians full access" ON public.patients
         FOR ALL TO authenticated
         USING (auth.jwt()->>'role' IN ('clinician', 'admin', 'service_role'))
         WITH CHECK (auth.jwt()->>'role' IN ('clinician', 'admin', 'service_role'));
     ```
     Grants clinicians and admins full management rights to register and update patient records.
   - **`Symptoms isolated select`**:
     ```sql
     CREATE POLICY "Symptoms isolated select" ON public.symptoms
         FOR SELECT TO authenticated
         USING (patient_id = auth.uid() OR auth.jwt()->>'role' IN ('clinician', 'admin', 'service_role'));
     ```
     Prevents BOLA / IDOR attacks by verifying that a patient user can only read symptom logs where `patient_id` matches their own verified JWT UID.
   - **`Symptoms authenticated insert`**:
     ```sql
     CREATE POLICY "Symptoms authenticated insert" ON public.symptoms
         FOR INSERT TO authenticated
         WITH CHECK (patient_id = auth.uid() OR auth.jwt()->>'role' IN ('clinician', 'admin', 'service_role'));
     ```
     Guarantees that patients cannot inject symptom observations under another patient's account ID.

---

## 4. Connecting the Backend to Supabase

1. Open your **Supabase Dashboard** -> **Project Settings** -> **Database**.
2. Locate the **Connection String** section and copy the **URI**:
   - For **Connection Pooling (Recommended)**:
     ```text
     postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[YOUR-REGION].pooler.supabase.com:6543/postgres?sslmode=require
     ```
   - For **Direct Connection**:
     ```text
     postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres?sslmode=require
     ```
3. Update `backend/.env`:
   ```env
   DATABASE_URL=postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[YOUR-REGION].pooler.supabase.com:6543/postgres?sslmode=require
   ```
4. Run migrations from your terminal:
   ```bash
   cd backend
   alembic upgrade head
   python3 -m app.database_init
   ```
5. Restart the backend:
   ```bash
   uvicorn app.main:app --reload
   ```

Symora will immediately route all symptom queries, insertions, and analytics to your Supabase PostgreSQL database.
