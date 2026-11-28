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
    CONSTRAINT check_severity_range CHECK (severity >= 1 AND severity <= 10),
    CONSTRAINT check_description_non_empty CHECK (length(trim(symptom_description)) > 0),
    CONSTRAINT uq_patient_timestamp UNIQUE (patient_id, timestamp)
);

-- 3. Indexes for High-Performance Chronological & Analytics Queries
CREATE INDEX IF NOT EXISTS idx_symptoms_patient_timestamp ON public.symptoms (patient_id, timestamp);
CREATE INDEX IF NOT EXISTS ix_symptoms_patient_id ON public.symptoms (patient_id);
CREATE INDEX IF NOT EXISTS ix_symptoms_timestamp ON public.symptoms (timestamp);

-- 4. Seed Demonstration Patient
INSERT INTO public.patients (id, name, created_at)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'Alex Johnson',
    timezone('utc'::text, now()) - INTERVAL '30 days'
)
ON CONFLICT (id) DO NOTHING;
```

---

## 3. Connecting the Backend to Supabase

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
